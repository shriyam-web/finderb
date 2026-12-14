#!/usr/bin/env bash
# Creates a tiny Amazon Linux 2023 box in ap-southeast-2 with an Elastic IP
# and runs services/cashfree-kyb-proxy. Requires AWS CLI login (profile finderb).
#
# Usage (from repo root, Git Bash / WSL):
#   export AWS_PROFILE=finderb
#   export AWS_REGION=ap-southeast-2
#   export PROXY_SHARED_SECRET='...'
#   export CASHFREE_SECURE_ID_CLIENT_ID='...'
#   export CASHFREE_SECURE_ID_CLIENT_SECRET='...'
#   export CASHFREE_SECURE_ID_PUBLIC_KEY='...'   # one line with \n
#   export CASHFREE_SECURE_ID_ENV=production
#   bash services/cashfree-kyb-proxy/deploy-ec2.sh
set -euo pipefail

PROFILE="${AWS_PROFILE:-finderb}"
REGION="${AWS_REGION:-ap-southeast-2}"
NAME="finderb-cashfree-kyb-proxy"
PORT=8787

: "${PROXY_SHARED_SECRET:?set PROXY_SHARED_SECRET}"
: "${CASHFREE_SECURE_ID_CLIENT_ID:?set CASHFREE_SECURE_ID_CLIENT_ID}"
: "${CASHFREE_SECURE_ID_CLIENT_SECRET:?set CASHFREE_SECURE_ID_CLIENT_SECRET}"
: "${CASHFREE_SECURE_ID_PUBLIC_KEY:?set CASHFREE_SECURE_ID_PUBLIC_KEY}"
CASHFREE_SECURE_ID_ENV="${CASHFREE_SECURE_ID_ENV:-production}"

echo "Using profile=$PROFILE region=$REGION"

AMI=$(aws ec2 describe-images --profile "$PROFILE" --region "$REGION" \
  --owners amazon \
  --filters "Name=name,Values=al2023-ami-2023*-arm64" "Name=state,Values=available" \
  --query 'sort_by(Images,&CreationDate)[-1].ImageId' --output text)
echo "AMI=$AMI"

SG_ID=$(aws ec2 describe-security-groups --profile "$PROFILE" --region "$REGION" \
  --filters "Name=group-name,Values=${NAME}-sg" \
  --query 'SecurityGroups[0].GroupId' --output text 2>/dev/null || true)
if [[ -z "$SG_ID" || "$SG_ID" == "None" ]]; then
  VPC_ID=$(aws ec2 describe-vpcs --profile "$PROFILE" --region "$REGION" \
    --filters Name=isDefault,Values=true --query 'Vpcs[0].VpcId' --output text)
  SG_ID=$(aws ec2 create-security-group --profile "$PROFILE" --region "$REGION" \
    --group-name "${NAME}-sg" --description "FinderB Cashfree KYC proxy" \
    --vpc-id "$VPC_ID" --query GroupId --output text)
  aws ec2 authorize-security-group-ingress --profile "$PROFILE" --region "$REGION" \
    --group-id "$SG_ID" --protocol tcp --port "$PORT" --cidr 0.0.0.0/0
  aws ec2 authorize-security-group-ingress --profile "$PROFILE" --region "$REGION" \
    --group-id "$SG_ID" --protocol tcp --port 22 --cidr 0.0.0.0/0 || true
fi
echo "SG=$SG_ID"

# Escape for embedding in user-data env file
escape() { printf '%s' "$1" | sed "s/'/'\\\\''/g"; }

USER_DATA=$(cat <<EOF
#!/bin/bash
set -euo pipefail
dnf install -y nodejs
mkdir -p /opt/cashfree-kyb-proxy
cat > /opt/cashfree-kyb-proxy/server.mjs <<'SERVER'
$(cat "$(dirname "$0")/server.mjs")
SERVER
cat > /opt/cashfree-kyb-proxy/package.json <<'PKG'
$(cat "$(dirname "$0")/package.json")
PKG
cat > /etc/cashfree-kyb-proxy.env <<ENV
PORT=${PORT}
PROXY_SHARED_SECRET='$(escape "$PROXY_SHARED_SECRET")'
CASHFREE_SECURE_ID_CLIENT_ID='$(escape "$CASHFREE_SECURE_ID_CLIENT_ID")'
CASHFREE_SECURE_ID_CLIENT_SECRET='$(escape "$CASHFREE_SECURE_ID_CLIENT_SECRET")'
CASHFREE_SECURE_ID_PUBLIC_KEY='$(escape "$CASHFREE_SECURE_ID_PUBLIC_KEY")'
CASHFREE_SECURE_ID_ENV='$(escape "$CASHFREE_SECURE_ID_ENV")'
ENV
cat > /etc/systemd/system/cashfree-kyb-proxy.service <<'UNIT'
[Unit]
Description=FinderB Cashfree KYC proxy
After=network.target

[Service]
Type=simple
EnvironmentFile=/etc/cashfree-kyb-proxy.env
WorkingDirectory=/opt/cashfree-kyb-proxy
ExecStart=/usr/bin/node /opt/cashfree-kyb-proxy/server.mjs
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now cashfree-kyb-proxy
EOF
)

INSTANCE_ID=$(aws ec2 run-instances --profile "$PROFILE" --region "$REGION" \
  --image-id "$AMI" \
  --instance-type t4g.nano \
  --security-group-ids "$SG_ID" \
  --user-data "$USER_DATA" \
  --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=${NAME}}]" \
  --query 'Instances[0].InstanceId' --output text)
echo "INSTANCE=$INSTANCE_ID"
aws ec2 wait instance-running --profile "$PROFILE" --region "$REGION" --instance-ids "$INSTANCE_ID"

ALLOC=$(aws ec2 allocate-address --profile "$PROFILE" --region "$REGION" \
  --domain vpc --query AllocationId --output text)
aws ec2 associate-address --profile "$PROFILE" --region "$REGION" \
  --instance-id "$INSTANCE_ID" --allocation-id "$ALLOC" >/dev/null
PUBLIC_IP=$(aws ec2 describe-addresses --profile "$PROFILE" --region "$REGION" \
  --allocation-ids "$ALLOC" --query 'Addresses[0].PublicIp' --output text)

echo ""
echo "DONE"
echo "Elastic IP (whitelist this in Cashfree): $PUBLIC_IP"
echo "CASHFREE_KYB_PROXY_URL=http://${PUBLIC_IP}:${PORT}"
echo "Add the same PROXY_SHARED_SECRET on Vercel as CASHFREE_KYB_PROXY_SECRET"
