"""Run both local services until the dashboard window's launcher is closed."""
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
import webbrowser
from contextlib import ExitStack
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent
HTTP = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def wait_ready(process, url):
    deadline = time.monotonic() + 180
    while time.monotonic() < deadline:
        if process.poll() is not None:
            raise RuntimeError(f"Service exited with code {process.returncode}. See the log above.")
        try:
            with HTTP.open(url, timeout=2) as response:
                return response.read()
        except (urllib.error.URLError, TimeoutError):
            time.sleep(0.4)
    raise RuntimeError(f"Timed out waiting for {url}")


def wait_port(process, port):
    for _ in range(150):
        if process.poll() is not None:
            raise RuntimeError(f"Service exited with code {process.returncode}")
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=0.5):
                return
        except OSError:
            time.sleep(.2)
    raise RuntimeError(f"Port {port} did not open")


def main():
    work = ROOT.parents[2] / "work"
    state = work / "live-state"
    node = shutil.which("node") or "node"
    pg_bin = work / "live-infra/node_modules/@embedded-postgres/windows-x64/native/bin"
    pg_port, redis_port, broker_port, model_port = (free_port() for _ in range(4))
    api_url = f"http://127.0.0.1:{free_port()}"
    api_port = api_url.rsplit(":", 1)[1]
    password = quote((state / "db-password").read_text().strip(), safe="")
    env = dict(os.environ, CC_DATABASE_URL=f"postgresql+psycopg://coldchain:{password}@127.0.0.1:{pg_port}/postgres",
               CC_TIMESCALE_ENABLED="false", CC_REDIS_URL=f"redis://127.0.0.1:{redis_port}/0",
               CC_MQTT_HOST="127.0.0.1", CC_MQTT_PORT=str(broker_port),
               CC_LAYA_URL=f"http://127.0.0.1:{model_port}", PYTHONUTF8="1", HF_HUB_OFFLINE="1")
    processes = []
    logs = ExitStack()
    def start(name, command, cwd):
        stream = logs.enter_context((state / (name+".log")).open("a", encoding="utf-8"))
        process = subprocess.Popen(command, cwd=cwd, env=env, stdout=stream, stderr=stream)
        processes.append(process)
        return process
    try:
        pg = start("postgres", [pg_bin/"postgres.exe", "-D", state/"pgdata", "-h","127.0.0.1","-p",str(pg_port)], state)
        wait_port(pg, pg_port)
        redis = start("redis", [next((work/"live-redis").rglob("redis-server.exe")), "--bind","127.0.0.1","--port",str(redis_port),"--save",""], state)
        wait_port(redis, redis_port)
        broker = start("mqtt", [node, work/"live-infra/broker.cjs",str(broker_port)], state)
        wait_port(broker, broker_port)
        model = start("model", [work/"gpu/Scripts/python.exe", "training/serve_coldchain.py","--base",work/"base",
                                 "--adapter","training/models/opendecider-coldchain-v2","--port",str(model_port)], ROOT)
        wait_ready(model, env["CC_LAYA_URL"]+"/openapi.json")
        probe = {"state":"A signed inspection rejected the batch.","questions":{"action":{"type":"choice","instructions":"Which action is appropriate?","criteria":{"hold":"preserve","dispose":"write off after QA approval"}}}}
        request = urllib.request.Request(env["CC_LAYA_URL"]+"/v1/systemone", data=json.dumps(probe).encode(), headers={"Content-Type":"application/json"})
        with HTTP.open(request, timeout=60) as response:
            if not json.load(response).get("answers"):
                raise RuntimeError("Model failed its startup inference check")
        api = subprocess.Popen([sys.executable, "-m", "uvicorn", "backend.main:app",
                                "--host", "127.0.0.1", "--port", api_port], cwd=ROOT, env=env)
        processes.append(api)
        wait_ready(api, api_url + "/api/trucks")
        health = json.loads(wait_ready(api, api_url+"/healthz"))
        if not health["database"] or not health["redis"]:
            raise RuntimeError(f"Data services failed startup: {health}")
        start("simulator", [sys.executable,"-u","sensor-simulator/simulator.py","--broker","127.0.0.1",
                            "--port",str(broker_port),"--interval","3"],ROOT)
        port = str(free_port())
        web_url = f"http://127.0.0.1:{port}"
        web = subprocess.Popen([shutil.which("node") or "node", "node_modules/vite/bin/vite.js",
                                "--host", "127.0.0.1", "--port", port, "--strictPort"],
                               cwd=ROOT / "frontend", env=dict(env, VITE_API_PROXY=api_url))
        processes.append(web)
        wait_ready(web, web_url + "/disruptions")
        trucks = json.loads(wait_ready(web, web_url + "/api/trucks"))["trucks"]
        print(f"Dashboard ready: {web_url}/disruptions ({len(trucks)} trucks).", flush=True)
        print("Keep this window open. Press Ctrl+C to stop.", flush=True)
        telemetry_url = web_url + "/api/trucks/T102/telemetry"
        deadline = time.monotonic() + 90
        first = json.loads(wait_ready(web, telemetry_url))
        while time.monotonic() < deadline:
            time.sleep(2)
            rows = json.loads(wait_ready(web, telemetry_url))
            if len(rows) >= 2 and (not first or rows[-1] != first[-1]):
                break
        else:
            raise RuntimeError("Chicken telemetry failed to advance")
        request = urllib.request.Request(web_url+"/api/simulation/scenario",
                  data=json.dumps({"truckId":"T102","scenario":"REFRIGERATION_FAILURE"}).encode(),
                  headers={"Content-Type":"application/json"})
        with HTTP.open(request, timeout=30) as response:
            scenario = json.load(response)
            if not scenario.get("published"):
                raise RuntimeError("Scenario did not reach the broker")
        print(f"Chicken telemetry: {web_url}/trucks/T102 | Simulation: {web_url}/simulation", flush=True)
        webbrowser.open(web_url + "/trucks/T102")
        while all(p.poll() is None for p in processes):
            time.sleep(1)
    except KeyboardInterrupt:
        pass
    finally:
        for process in reversed(processes):
            if process.poll() is None:
                if process is processes[0]:
                    subprocess.run([pg_bin/"pg_ctl.exe","-D",state/"pgdata","-m","fast","stop"], timeout=40)
                else:
                    process.terminate()
        logs.close()


if __name__ == "__main__":
    main()
