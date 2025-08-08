#!/bin/bash

# AWS Infrastructure Setup Script for Fragments Microservice
# Run this script to set up the required AWS resources

set -e

REGION="us-east-1"
CLUSTER_NAME="fragments-cluster"
SERVICE_NAME="fragments-service"
TASK_DEFINITION="fragments-task"
ECR_REPOSITORY="fragments"
S3_BUCKET="fragments-data-bucket-$(date +%s)"
DYNAMODB_TABLE="fragments"
ALB_NAME="fragments-lb"

echo "Setting up AWS infrastructure for Fragments Microservice..."

# Create ECR Repository
echo "Creating ECR repository..."
aws ecr create-repository \
  --repository-name $ECR_REPOSITORY \
  --region $REGION || echo "ECR repository may already exist"

# Get ECR URI
ECR_URI=$(aws ecr describe-repositories \
  --repository-names $ECR_REPOSITORY \
  --region $REGION \
  --query 'repositories[0].repositoryUri' \
  --output text)

echo "ECR Repository URI: $ECR_URI"

# Create S3 bucket for fragment data
echo "Creating S3 bucket..."
aws s3 mb s3://$S3_BUCKET --region $REGION

# Enable versioning on S3 bucket
aws s3api put-bucket-versioning \
  --bucket $S3_BUCKET \
  --versioning-configuration Status=Enabled

# Create DynamoDB table
echo "Creating DynamoDB table..."
aws dynamodb create-table \
  --table-name $DYNAMODB_TABLE \
  --attribute-definitions \
    AttributeName=ownerId,AttributeType=S \
    AttributeName=id,AttributeType=S \
  --key-schema \
    AttributeName=ownerId,KeyType=HASH \
    AttributeName=id,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST \
  --region $REGION || echo "DynamoDB table may already exist"

# Create ECS cluster
echo "Creating ECS cluster..."
aws ecs create-cluster \
  --cluster-name $CLUSTER_NAME \
  --region $REGION || echo "ECS cluster may already exist"

# Create IAM role for ECS tasks
echo "Creating IAM role for ECS tasks..."
cat > trust-policy.json << EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "ecs-tasks.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
EOF

aws iam create-role \
  --role-name fragments-task-role \
  --assume-role-policy-document file://trust-policy.json || echo "Role may already exist"

# Attach policies to the role
aws iam attach-role-policy \
  --role-name fragments-task-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy

# Create custom policy for S3 and DynamoDB access
cat > fragments-policy.json << EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:Query",
        "dynamodb:Scan"
      ],
      "Resource": "arn:aws:dynamodb:$REGION:*:table/$DYNAMODB_TABLE"
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::$S3_BUCKET/*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket"
      ],
      "Resource": "arn:aws:s3:::$S3_BUCKET"
    }
  ]
}
EOF

aws iam create-policy \
  --policy-name fragments-service-policy \
  --policy-document file://fragments-policy.json || echo "Policy may already exist"

aws iam attach-role-policy \
  --role-name fragments-task-role \
  --policy-arn arn:aws:iam::$(aws sts get-caller-identity --query Account --output text):policy/fragments-service-policy

# Get role ARN
ROLE_ARN=$(aws iam get-role --role-name fragments-task-role --query 'Role.Arn' --output text)

# Create VPC and networking (simplified - you might want to use existing VPC)
echo "Setting up networking..."
VPC_ID=$(aws ec2 create-vpc --cidr-block 10.0.0.0/16 --query 'Vpc.VpcId' --output text --region $REGION)
aws ec2 modify-vpc-attribute --vpc-id $VPC_ID --enable-dns-hostnames --region $REGION
aws ec2 modify-vpc-attribute --vpc-id $VPC_ID --enable-dns-support --region $REGION

# Create subnets
SUBNET1_ID=$(aws ec2 create-subnet --vpc-id $VPC_ID --cidr-block 10.0.1.0/24 --availability-zone ${REGION}a --query 'Subnet.SubnetId' --output text --region $REGION)
SUBNET2_ID=$(aws ec2 create-subnet --vpc-id $VPC_ID --cidr-block 10.0.2.0/24 --availability-zone ${REGION}b --query 'Subnet.SubnetId' --output text --region $REGION)

# Create internet gateway
IGW_ID=$(aws ec2 create-internet-gateway --query 'InternetGateway.InternetGatewayId' --output text --region $REGION)
aws ec2 attach-internet-gateway --vpc-id $VPC_ID --internet-gateway-id $IGW_ID --region $REGION

# Create route table and route
RT_ID=$(aws ec2 create-route-table --vpc-id $VPC_ID --query 'RouteTable.RouteTableId' --output text --region $REGION)
aws ec2 create-route --route-table-id $RT_ID --destination-cidr-block 0.0.0.0/0 --gateway-id $IGW_ID --region $REGION
aws ec2 associate-route-table --subnet-id $SUBNET1_ID --route-table-id $RT_ID --region $REGION
aws ec2 associate-route-table --subnet-id $SUBNET2_ID --route-table-id $RT_ID --region $REGION

# Create security group
SG_ID=$(aws ec2 create-security-group \
  --group-name fragments-sg \
  --description "Security group for fragments microservice" \
  --vpc-id $VPC_ID \
  --query 'GroupId' \
  --output text \
  --region $REGION)

aws ec2 authorize-security-group-ingress \
  --group-id $SG_ID \
  --protocol tcp \
  --port 8080 \
  --cidr 0.0.0.0/0 \
  --region $REGION

# Clean up temporary files
rm -f trust-policy.json fragments-policy.json

echo "AWS infrastructure setup completed!"
echo "ECR Repository URI: $ECR_URI"
echo "S3 Bucket: $S3_BUCKET" 
echo "DynamoDB Table: $DYNAMODB_TABLE"
echo "ECS Cluster: $CLUSTER_NAME"
echo "VPC ID: $VPC_ID"
echo "Subnet IDs: $SUBNET1_ID, $SUBNET2_ID"
echo "Security Group ID: $SG_ID"

echo "Next steps:"
echo "1. Build and push Docker image to ECR"
echo "2. Create ECS task definition"
echo "3. Create ECS service"
echo "4. Create Application Load Balancer"
