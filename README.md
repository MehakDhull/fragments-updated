# Fragments Microservice

A RESTful microservice for managing text and image fragments with format conversion capabilities, built with Node.js, Express, and AWS integration.

## Features

- **Fragment Management**: CRUD operations for text, image, and JSON fragments
- **Format Conversion**: Convert between supported formats (Markdown→HTML, image format conversions)
- **Authentication**: Bearer token authentication middleware
- **AWS Integration**: DynamoDB for metadata storage, S3 for fragment data
- **Docker Support**: Full containerization with Docker Compose
- **Comprehensive Testing**: Unit tests, integration tests, and Hurl API tests
- **CI/CD Pipeline**: GitHub Actions for automated testing and deployment

## Supported Fragment Types

- **Text**: `text/plain`, `text/markdown`, `text/html`
- **JSON**: `application/json`
- **Images**: `image/png`, `image/jpeg`, `image/webp`, `image/gif`

## API Endpoints

- `GET /v1/fragments/health` - Health check
- `GET /v1/fragments` - Get user's fragments
- `POST /v1/fragments` - Create new fragment
- `GET /v1/fragments/:id` - Get fragment metadata
- `GET /v1/fragments/:id/data` - Get fragment data (with format conversion)
- `PUT /v1/fragments/:id` - Update fragment
- `DELETE /v1/fragments/:id` - Delete fragment

## Quick Start

### Prerequisites

- Node.js 18+
- Docker and Docker Compose
- AWS CLI (for production deployment)

### Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd fragments-microservice
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development environment**
   ```bash
   npm run compose:up
   ```

4. **Run tests**
   ```bash
   npm test
   npm run coverage
   ```

5. **Run Hurl integration tests**
   ```bash
   npm run test:hurl
   ```

### Docker Commands

```bash
# Build Docker image
npm run docker:build

# Run with Docker Compose (includes DynamoDB Local + LocalStack)
npm run compose:up

# Stop services
npm run compose:down

# View logs
docker-compose logs -f fragments
```

## Environment Configuration

### Development (.env)
```env
NODE_ENV=development
PORT=8080
LOG_LEVEL=debug
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=test
AWS_SECRET_ACCESS_KEY=test
AWS_DYNAMODB_ENDPOINT_URL=http://localhost:8000
AWS_S3_ENDPOINT_URL=http://localhost:4566
```

### Production (.env.production)
```env
NODE_ENV=production
PORT=8080
AWS_REGION=us-east-1
FRAGMENTS_TABLE_NAME=fragments
AWS_S3_BUCKET_NAME=fragments-data-bucket
```

## Testing

The project includes comprehensive test coverage:

- **Unit Tests**: `npm test -- --testPathPattern=tests/unit`
- **Integration Tests**: `npm run test:integration`
- **API Tests with Hurl**: `npm run test:hurl`
- **Coverage Report**: `npm run coverage`

Current test coverage: **83%+** with thresholds enforced.

## AWS Deployment

### Setup AWS Infrastructure

```bash
# Run the setup script
chmod +x scripts/aws-setup.sh
./scripts/aws-setup.sh
```

This creates:
- ECR repository
- S3 bucket
- DynamoDB table
- ECS cluster
- VPC and networking
- IAM roles and policies

### GitHub Actions Secrets

Required secrets for CI/CD:

```
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
DOCKERHUB_USERNAME
DOCKERHUB_TOKEN
```

### Deployment Process

1. **CI Pipeline** (on push to main):
   - ESLint
   - Unit tests
   - Integration tests
   - Docker build and push

2. **CD Pipeline** (on git tag):
   - Build and push to ECR
   - Deploy to ECS
   - Health check verification

## Format Conversions

### Text Conversions
- Markdown → HTML, Plain Text
- HTML → Plain Text
- JSON → Formatted Plain Text

### Image Conversions
- PNG ↔ JPEG ↔ WebP ↔ GIF

### Usage Example
```bash
# Get fragment as different format
GET /v1/fragments/{id}/data.html
GET /v1/fragments/{id}/data.txt
GET /v1/fragments/{id}/data.png
```

## Authentication

The service uses Bearer token authentication:

```bash
# Example request
curl -H "Authorization: Bearer user1" \
     -H "Content-Type: text/plain" \
     -d "Hello, world!" \
     POST http://localhost:8080/v1/fragments
```

For development, any non-empty Bearer token is accepted.

## Monitoring and Logging

- **Winston** for structured logging
- **Health check** endpoint for monitoring
- **CloudWatch** integration in AWS
- **Error tracking** and request logging

## Development

### Project Structure
```
src/
├── middleware/     # Authentication middleware
├── models/         # Fragment model
├── routes/         # Express routes
├── services/       # Business logic (AWS, conversions)
└── utils/          # Utilities (logging, responses)

tests/
├── unit/           # Unit tests
├── integration/    # Integration tests
└── setup.js        # Test configuration
```

### Adding New Features

1. Write tests first (TDD approach)
2. Implement feature
3. Update documentation
4. Ensure coverage thresholds are met

## Contributing

1. Fork the repository
2. Create a feature branch
3. Write tests for new functionality
4. Implement the feature
5. Ensure all tests pass
6. Submit a pull request

## License

MIT License - see LICENSE file for details.
