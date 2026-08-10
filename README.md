# Application 1

A basic Hello World Express application, dockerized and configured.

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the server:
   ```bash
   npm start
   ```
   The application will listen on port `3001`.

## Endpoints

- `GET /` - Returns "Hello World from Application 1!"
- `GET /health` - Returns JSON `{"status":"UP"}` indicating health status

## Running with Docker (Standalone)

1. Build the image:
   ```bash
   docker build -t application1 .
   ```
2. Run the container:
   ```bash
   docker run -p 3001:3001 application1
   ```
