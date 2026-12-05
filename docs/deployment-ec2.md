# EC2 demo deployment

This guide runs the HISN demo stack on one Ubuntu EC2 instance. It uses the
optional Laya model only when explicitly enabled, so the default stack fits a
small instance more comfortably.

## Launch settings

In AWS EC2, create one instance with:

- Name: `HISN-demo`
- Region: `us-east-1` (the region used for the estimate below)
- AMI: Ubuntu Server LTS, 64-bit x86
- Instance type: `t3.small` (2 vCPU, 2 GiB RAM)
- Storage: 20 GiB, `gp3`
- Public IP: enabled
- Security group: SSH (`22`) from **My IP**; TCP (`5173`) from `0.0.0.0/0`
- Key pair: create and download a `.pem` file; keep it private

At the console's displayed Linux rate of $0.0208/hour, 60 days of compute is
about $30. One public IPv4 address adds about $7.20 for 60 days; 20 GiB of gp3
storage is about $3.20 over two months at the us-east-1 rate. This estimate
excludes taxes and unusually high outbound traffic. Check the account's current
AWS estimate before launching.

## Install and start

Connect from a Mac terminal, replacing the key path and public IP:

```bash
chmod 400 ~/Downloads/YOUR-KEY.pem
ssh -i ~/Downloads/YOUR-KEY.pem ubuntu@YOUR_EC2_PUBLIC_IP
```

Install Docker Engine and Compose from Docker's official Ubuntu repository, as
described in <https://docs.docker.com/engine/install/ubuntu/>. Then add Git and
allow the `ubuntu` account to run Docker:

```bash
sudo apt-get update
sudo apt-get install -y git
sudo systemctl enable --now docker
sudo usermod -aG docker ubuntu
```

Disconnect and reconnect so the group change takes effect. Then:

```bash
git clone https://github.com/param3026/Next-Gen-QSTP-Hackathon.git
cd Next-Gen-QSTP-Hackathon
nano .env
```

Put a unique long password in the file:

```env
PGUSER=coldchain
PGPASSWORD=REPLACE_WITH_A_LONG_RANDOM_PASSWORD
PGDATABASE=coldchain
CC_CORS_ORIGINS=*
CC_LAYA_ENABLED=false
```

Save the file, then launch the stack:

```bash
docker compose up -d --build
```

Use `docker compose ps` to check the containers and `docker compose logs -f`
to view startup logs. From your laptop, open
`http://YOUR_EC2_PUBLIC_IP:5173`. The frontend proxies API and WebSocket
requests to FastAPI on the same host.

The Compose services use `restart: unless-stopped`, so Docker brings them back
after a machine reboot. PostgreSQL data lives in the `db_data` Docker volume.

To update after pushing code to GitHub, SSH into the instance and run:

```bash
cd ~/Next-Gen-QSTP-Hackathon
git pull
docker compose up -d --build
```

The instance is a manual Git checkout; a Git push by itself does not deploy.
