# Univeral-AI-Job-Agent
Universal AI Job Agent is a full-stack web application that helps job seekers search and filter job opportunities, manage resumes, and track applications. It provides secure login, a centralized dashboard, and application management to simplify and organize the job search process.

# Universal AI Job Agent

A Full-Stack Job Search and Application Management Platform

## 📌 Project Overview

Universal AI Job Agent is a full-stack web application designed to simplify and organize the job search process. It provides a centralized platform where job seekers can explore job opportunities, filter vacancies, manage resumes, and track their job applications.

The application combines a React-based frontend with a Spring Boot backend and PostgreSQL database to provide an organized and user-friendly job search experience.

## 🎯 Problem Statement

Job seekers often use multiple platforms to search for job opportunities, manage resumes, and track applications. Managing these activities separately makes it difficult to organize job-search information and monitor application progress.

Universal AI Job Agent addresses this problem by bringing essential job-search and application-management activities together in one platform.

## ✨ Key Features

### 1. User Authentication
- User registration and login.
- Secure authentication using JWT.
- Password management.
- Forgot password functionality.

### 2. Dashboard
- Centralized dashboard for job seekers.
- Overview of job-search activities.
- Application and interview statistics.
- Easy navigation between modules.

### 3. Job Search and Filtering
- Explore available job opportunities.
- Search jobs by title and company.
- Filter jobs based on location.
- Filter jobs by job type.
- View job descriptions and relevant details.
- Access career portal opportunities.

### 4. Resume Management
- Upload and manage resumes.
- Extract text from uploaded resumes.
- Identify skills from resume content.
- Maintain resume information.

### 5. Application Tracking
- Manage job application records.
- Track application progress.
- Maintain company and job-role details.
- Organize application information in one place.

### 6. Settings
- Manage account-related settings.
- Access user preferences.

## 🛠️ Technologies Used

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- Vite
- React Router DOM
- Lucide React

### Backend
- Java 21
- Spring Boot
- Spring Security
- Spring Data JPA
- Hibernate
- REST APIs
- Maven
- JWT Authentication

### Database
- PostgreSQL

### Development Tools
- Visual Studio Code
- IntelliJ IDEA
- Git
- GitHub
- Postman

## 🏗️ System Architecture

The application follows a three-tier architecture.

1. **Presentation Layer:** React.js provides the user interface and handles user interactions.
2. **Application Layer:** Spring Boot handles REST API requests, authentication, validation, and business logic.
3. **Database Layer:** PostgreSQL stores user information, resumes, job details, and application records.

### Application Flow

User → React Frontend → Spring Boot REST APIs → Service Layer → Repository Layer → PostgreSQL Database

## 📂 Project Structure

```text
Universal-AI-Job-Agent/
│
├── universal-job-agent-backend/
│   │
│   ├── src/main/java/com/jobagent/
│   │   ├── config/
│   │   ├── controller/
│   │   ├── dto/
│   │   ├── entity/
│   │   ├── repository/
│   │   ├── security/
│   │   └── service/
│   │
│   ├── src/main/resources/
│   │   └── application.properties
│   │
│   ├── pom.xml
│   └── mvnw.cmd
│
└── universal-job-agent-frontend/
    └── universal-job-agent-frontend/
        │
        ├── public/
        ├── src/
        │   ├── assets/
        │   ├── components/
        │   ├── pages/
        │   ├── services/
        │   ├── App.jsx
        │   ├── App.css
        │   ├── index.css
        │   └── main.jsx
        │
        ├── package.json
        └── vite.config.js
```

## ⚙️ Installation and Setup

Follow these steps to run the project locally.

### Prerequisites

Install the following software:

- Java JDK 21
- Node.js and npm
- PostgreSQL
- IntelliJ IDEA
- Visual Studio Code
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/pavithra-pavi-k/Univeral-AI-Job-Agent.git
```

Navigate to the project directory:

```bash
cd Univeral-AI-Job-Agent
```

### 2. Backend Setup

Open the backend folder in IntelliJ IDEA.

```bash
cd universal-job-agent-backend
```

Configure your PostgreSQL database connection in:

`src/main/resources/application.properties`

Update the database URL, username, password, and other required application settings according to your local environment.

Build the backend:

```bash
mvnw.cmd clean install
```

Run the Spring Boot application:

```bash
mvnw.cmd spring-boot:run
```

Backend URL:

```text
http://localhost:8080
```

### 3. Frontend Setup

Open another terminal in Visual Studio Code.

Navigate to the frontend directory:

```bash
cd universal-job-agent-frontend/universal-job-agent-frontend
```

Install dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

### 4. Run the Application

Make sure PostgreSQL is running, followed by the Spring Boot backend and React frontend.

Open the frontend URL in your browser:

```text
http://localhost:5173
```

Register an account or log in to access the application.

## 🔐 Security

- JWT-based authentication.
- Spring Security configuration.
- Protected application endpoints.
- User authentication and validation.

Keep database credentials and JWT secrets private. Do not commit passwords or sensitive configuration files to GitHub.

## 🚀 Future Enhancements

- Advanced AI-based job recommendations.
- Integration with more external job portals.
- Automated job application assistance.
- Email notifications for application updates.
- Enhanced resume analysis and job matching.
- Deployment to a cloud platform.

## 👩‍💻 Developer

**Pavithra**

GitHub: https://github.com/pavithra-pavi-k

Project Repository: https://github.com/pavithra-pavi-k/Univeral-AI-Job-Agent

## 📄 License

This project is developed for educational and learning purposes.
