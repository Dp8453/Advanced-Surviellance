# 🚀 Advanced AI Surveillance Platform

> **A production-inspired AI-powered CCTV surveillance platform built with the MERN Stack, real-time communication, distributed job processing, and semantic AI search.**

## 📖 Overview

Advanced AI Surveillance Platform is a full-stack surveillance management system that enables users to upload CCTV footage, process videos asynchronously, extract AI-powered insights, perform semantic searches, monitor live processing, and manage investigations through a modern dashboard.

The project focuses on **software engineering best practices** while integrating practical AI capabilities. It combines scalable backend architecture, distributed processing, caching, real-time updates, and AI-assisted video analysis.

---

# ✨ Key Features

## 🎥 Video Management

* Upload CCTV videos
* Background video processing
* Automatic thumbnail generation
* Frame extraction using FFmpeg
* Video library management

---

## 🤖 AI-Powered Analysis

* Google Gemini Vision integration
* Automatic frame analysis
* Object and person understanding
* Metadata extraction
* Embedding generation
* Semantic search support
* Hybrid keyword + AI search

---

## 📡 Real-Time Dashboard

* Socket.IO powered live updates
* Live upload progress
* Real-time notifications
* Processing status updates
* Live surveillance dashboard

---

## ⚙️ Background Processing

* BullMQ Job Queue
* Dedicated Workers
* Retry mechanism
* Queue monitoring
* Background AI processing
* Intelligent task scheduling

---

## ⚡ Performance Optimizations

* Redis caching
* Intelligent cache invalidation
* Background workers
* Queue-based architecture
* API response optimization

---

## 🔍 Investigation Tools

* AI search
* Timeline reconstruction
* Investigation management
* Detection history
* Search history
* Camera tracking support

---

## 🔐 Security

* JWT Authentication
* Protected Routes
* Role-based authorization
* Request validation
* Global error handling
* Environment validation

---

# 🏗️ Project Architecture

```text
                React + TypeScript
                        │
                        ▼
               Socket.IO + REST API
                        │
                        ▼
          Express.js + TypeScript Backend
                        │
        ┌───────────────┼───────────────┐
        ▼               ▼               ▼
 Repository Layer   Redis Cache     BullMQ Queue
        │               │               │
        ▼               │               ▼
   MongoDB          Cache Layer     Worker Services
                                        │
        ┌───────────────┼───────────────┐
        ▼               ▼               ▼
     FFmpeg        Gemini Vision     Embeddings
        │               │               │
        └───────────────┼───────────────┘
                        ▼
                    MongoDB
```

---

# 🛠️ Tech Stack

## Frontend

* React
* TypeScript
* Vite
* React Router
* Axios
* Socket.IO Client

---

## Backend

* Node.js
* Express.js
* TypeScript
* MongoDB
* Mongoose

---

## AI & Video Processing

* Google Gemini Vision API
* FFmpeg
* Vector Embeddings
* Semantic Search

---

## Infrastructure

* Redis
* BullMQ
* Socket.IO

---

## Documentation & Validation

* Swagger/OpenAPI
* Zod / Request Validation
* Centralized Error Handling
* Logging

---

# 📂 Project Structure

```text
Advanced-AI-Surveillance/
│
├── client/
│   ├── src/
│   ├── public/
│   └── ...
│
└── server/
    ├── src/
    │   ├── config/
    │   ├── controllers/
    │   ├── repositories/
    │   ├── services/
    │   ├── workers/
    │   ├── socket/
    │   ├── middleware/
    │   ├── routes/
    │   ├── models/
    │   ├── queues/
    │   └── utils/
    └── ...
```

---

# ⚙️ Software Engineering Highlights

The backend follows a layered architecture:

```text
Controller
      │
      ▼
Service
      │
      ▼
Repository
      │
      ▼
MongoDB
```

Implemented engineering practices include:

* Repository Pattern
* DTO Layer
* SOLID Principles
* Modular Services
* Centralized Configuration
* Background Workers
* Queue Architecture
* Intelligent Caching
* Socket-Based Real-Time Communication
* Standardized API Responses
* Global Exception Handling

---

# 🚀 Getting Started

## Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/Advanced-Surveillance.git
cd Advanced-Surveillance
```

---

## Install Frontend

```bash
cd client
npm install
```

---

## Install Backend

```bash
cd ../server
npm install
```

---

## Configure Environment

Create a `.env` file in the `server` directory and configure:

```env
PORT=
MONGO_URI=
JWT_SECRET=
REDIS_URL=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=
AWS_BUCKET_NAME=
GEMINI_API_KEY=
```

---

## Run Backend

```bash
npm run dev
```

---

## Run Frontend

```bash
cd client
npm run dev
```

---

# 📈 Future Enhancements

* Docker & Docker Compose
* CI/CD Pipeline
* Kubernetes Deployment
* Prometheus & Grafana Monitoring
* OpenTelemetry Tracing
* Multi-camera Live Streaming
* Face Recognition (optional)
* Mobile Application
* Multi-tenant Architecture

---

# 🎯 Learning Outcomes

This project demonstrates practical experience with:

* Full-Stack MERN Development
* Distributed Systems
* Queue-Based Processing
* Real-Time Communication
* AI Integration
* Video Processing Pipelines
* REST API Design
* Scalable Backend Architecture
* Production-Oriented Engineering Practices

---

# 📄 License

This project is created for educational, research, and portfolio purposes.

---

## 👨‍💻 Author

**Dhananjay Pandey**

If you found this project interesting, consider giving it a ⭐ on GitHub!
