pipeline {
  agent any

  environment {
    REACT_APP_BACKEND_URL = 'http://localhost:8000'
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Build Docker Images') {
      steps {
        bat 'docker compose build'
      }
    }

    stage('Deploy Containers') {
      steps {
        withCredentials([string(credentialsId: 'gemini-api-key', variable: 'GEMINI_API_KEY')]) {
          bat 'docker compose up -d --remove-orphans'
        }
      }
    }

    stage('Health Check') {
      steps {
        powershell '''
          Start-Sleep -Seconds 5
          Invoke-WebRequest -Uri "http://localhost:8000/docs" -UseBasicParsing | Out-Null
          Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing | Out-Null
          Write-Host "Both services are up!"
        '''
      }
    }
  }

  post {
    always {
      bat 'docker image prune -f'
    }
  }
}
