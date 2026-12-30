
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
        sh 'docker compose build'
      }
    }

    stage('Deploy Containers') {
      steps {
        withCredentials([
          string(
            credentialsId: 'gemini-api-key',
            variable: 'GEMINI_API_KEY'
          )
        ]) {
          sh 'docker compose up -d backend frontend'
        }
      }
    }

    stage('Health Check') {
      steps {
        sh '''
          sleep 5
          curl -f http://localhost:8000/docs
          curl -f http://localhost:3000
          echo "Both services are up!"
        '''
      }
    }
  }

  post {
    always {
      sh 'docker image prune -f'
    }
  }
}
