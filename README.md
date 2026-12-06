# Fullstack Cloud Application on AWS

Aplikasi web full-stack (Frontend & Backend Node.js/Express) yang di-deploy secara otomatis ke **Amazon ECS** di *region* `ap-southeast-3` (Jakarta) melalui **GitHub Actions**, dilengkapi *load balancing* menggunakan **Application Load Balancer (ALB)**, pemantauan metrik & log melalui **AWS CloudWatch** dan **Grafana**, serta pengaturan performa, keamanan, dan strategi *scaling*.

---

## Arsitektur & Layanan Cloud

- **Region:** `ap-southeast-3` (Asia Pacific - Jakarta)
- **VPC:** `vpc-0acdb47150fba029f`
- **Container Registry:** Amazon ECR (`fullstack-frontend`, `fullstack-backend`)
- **Compute / Orchestration:** Amazon ECS (`fullstack-cluster`, service `fullstack-service`, task definition `fullstack-app-task`)
- **Load Balancing:** Application Load Balancer (`fullstack-alb`) & Target Group (`fullstack-tg`)
- **Monitoring & Logging:** AWS CloudWatch Metrics & CloudWatch Logs (`/ecs/fullstack-app-task`) + Grafana Dashboard (`Fullstack ECS & ALB Monitoring`)

---

## CI/CD Pipeline (Build, Test, Deploy)

Pipeline CI/CD terpusat di `.github/workflows/deploy.yml` (workflow lama `ci-cd.yml` telah dihapus) dengan alur:

1. **Automated Test (`test`):** Menjalankan pengujian otomatis *backend* (`npm ci` dan `npm test` / `node --test tests/app.test.js`) pada setiap *push* dan *pull request* ke *branch* `main`.
2. **Build & Push (`build-and-deploy`):** Berjalan setelah job `test` sukses pada *push* ke `main`; membangun *image* Docker `frontend` dan `backend` lalu mengunggahnya ke Amazon ECR dengan tag `${{ github.sha }}` dan `latest`.
3. **Deploy to ECS:** Mengambil *task definition* terbaru (`fullstack-app-task`), memperbarui *image* kontainer `frontend` dan `backend`, lalu melakukan *deployment* ke `fullstack-service` pada `fullstack-cluster` hingga *service* stabil.

---

## Deployment ke AWS

1. *Image* Docker dibangun di GitHub Actions dan disimpan di Amazon ECR (`ap-southeast-3`).
2. *Task definition* `fullstack-app-task` menjalankan kontainer `frontend` dan `backend` dalam *cluster* `fullstack-cluster`.
3. Service `fullstack-service` terhubung ke *target group* `fullstack-tg` di belakang `fullstack-alb` untuk melayani trafik HTTP.

---

## Monitoring (Log & Grafana Dashboard)

### 1. Log Kontainer (AWS CloudWatch Logs)
- *Task definition* `fullstack-app-task` menggunakan log driver `awslogs` ke *log group* `/ecs/fullstack-app-task` di *region* `ap-southeast-3` dengan *stream prefix* `ecs`.
- Log stream aktif untuk kontainer `frontend` dan `backend` dapat dipantau langsung di **AWS CloudWatch -> Log groups -> `/ecs/fullstack-app-task`**, maupun melalui menu **Explore** di Grafana menggunakan *data source* CloudWatch (mode *Logs*).

### 2. Dashboard Monitoring Grafana
- Grafana terhubung ke *data source* AWS CloudWatch (`ap-southeast-3`) menggunakan kredensial IAM *least-privilege*.
- Dashboard **`Fullstack ECS & ALB Monitoring`** memantau metrik utama seperti:
  - Kesehatan target / host (`HealthyHostCount`)
  - Error load balancer (`HTTPCode_ELB_5XX_Count`)
  - *Request count* dan *response time* / latensi
  - Utilisasi sumber daya (CPU & Memory)

---

## Pengaturan Performa, Keamanan, & Strategi Scaling

### Performa
- **Target Group (`fullstack-tg`):** Menggunakan *protocol* `HTTP` pada port `80` dengan *health check* pada path `/` (interval `30s`, timeout `5s`, *healthy threshold* `5`, *unhealthy threshold* `2`, *success codes* `200`).
- **Distribusi Trafik:** Trafik publik masuk melalui `fullstack-alb` dan diteruskan ke *target* yang berstatus *healthy*.

### Keamanan
- **Security Group ALB (`alb-sg` / `sg-022dde9813b3346b5`):** Mengizinkan *inbound* HTTP (`TCP` port `80`) dari `0.0.0.0/0` untuk akses publik ALB, tanpa membuka port administratif yang tidak diperlukan.
- **Kredensial & Akses:** Kredensial AWS untuk CI/CD disimpan di **GitHub Secrets** (tidak di-hardcode di repositori), dan akses baca metrik/log ke CloudWatch menggunakan IAM *least-privilege*.

### Strategi Scaling
- **Kapasitas Saat Ini:** `fullstack-service` berjalan dengan konfigurasi *desired count* **1 task** (`1 running`, `0 pending`) menggunakan *task definition* `fullstack-app-task` revisi terbaru, dan belum mengaktifkan kebijakan *Service Auto Scaling* otomatis.
- **Pengembangan Berikutnya:** Dapat ditingkatkan ke *Service Auto Scaling* (misalnya *target tracking* berdasarkan rata-rata utilisasi CPU/Memory dengan batas *minimum* dan *maximum tasks* sesuai kebutuhan beban).

---

## Menjalankan Pengujian Lokal

```bash
cd backend
node --test tests/app.test.js