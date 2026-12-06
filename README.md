# LLM-Powered RESTful Web Service – Darija Translator

An LLM-powered translation platform that translates text from different languages, especially English, into Moroccan Arabic (Darija). The project provides a centralized RESTful API built with Spring Boot and multiple client applications, including a Chrome extension, a PHP web application, a Python application, and a React Native mobile application.

## Overview

The main objective of this project is to make Moroccan Darija translation accessible through different platforms using Large Language Models (LLMs).

The backend exposes a secured REST API that receives text from client applications, sends it to an LLM for translation, and returns the translated result.

## Features

### Backend – Spring Boot
- RESTful API for text translation.
- Integration with Groq LLM API.
- Translation from different source languages into Moroccan Darija.
- Layered architecture for better maintainability.
- Basic Authentication for endpoint security.
- JSON-based request and response handling.

### Chrome Translator Extension
- Built using Chrome Extension Manifest V3.
- Integration with Chrome Side Panel API.
- Context menu integration (right-click).
- Automatic translation of selected text.
- Speech translation.
- Text-to-Speech (read translated text aloud).

### PHP Translator
- Web-based translation interface.
- Communication with the Spring Boot REST API.
- Display of translated text.

### Python Translator
- Python-based translation client.
- Communication with the REST API.
- Display of translation results.

### React Native Mobile Application
- Cross-platform mobile application.
- Translation through the REST API.
- User-friendly interface.

## Project Architecture

The project follows a client-server architecture.

All client applications communicate with a centralized Spring Boot backend through HTTP requests.

```text
                 +----------------------+
                 |     Groq LLM API     |
                 +----------+-----------+
                            |
                            |
                 +----------v-----------+
                 |   Spring Boot API     |
                 |   TranslatorResource |
                 |                      |
                 |   SecurityConfig     |
                 |   TranslationService |
                 |   DTOs               |
                 +----------+-----------+
                            |
             +--------------+--------------+
             |              |              |
       +-----v-----+  +-----v-----+  +-----v------+
       |  Chrome   |  |    PHP    |  |   Python   |
       | Extension |  |   Client  |  |   Client   |
       +-----------+  +-----------+  +------------+
                            |
                     +------v-------+
                     | React Native |
                     | Mobile App   |
                     +--------------+
```
## UML Diagrams

### 1. Class Diagram
![Class Diagram](docs/class-diagram.jpeg)

### 2. Deployment Diagram
![Deployment Diagram](docs/deployment-diagram.jpeg)

### 3. Sequence Diagram
![Sequence Diagram](docs/sequence-diagram.jpeg)

### 4. Use Case Diagram
![Use Case Diagram](docs/use-case-diagram.jpeg)

## Technologies Used

| Component | Technologies |
|---|---|
| Backend | Java, Spring Boot, Maven |
| REST API | Spring Web, HTTP, JSON |
| LLM | Groq API |
| Security | Spring Security, Basic Authentication |
| Chrome Extension | JavaScript, HTML, CSS, Manifest V3 |
| PHP Client | PHP, HTML, CSS |
| Python Client | Python |
| Mobile Application | React Native, Expo |
| API Testing | Postman |
| Version Control | Git, GitHub |

## Project Structure

```text
LLM-powered-RESTful-Web-Service/
│
├── chrome-translator-extension/
│   ├── background.js
│   ├── manifest.json
│   ├── permissions.html
│   ├── permissions.js
│   ├── sidepanel.css
│   ├── sidepanel.html
│   └── sidepanel.js
│
├── DarijaTranslator/
│   ├── assets/
│   ├── App.js
│   ├── index.js
│   ├── app.json
│   └── package.json
│── docs/
│   ├── class-diagram.png
│   ├── deployment-diagram.png
│   ├── sequence-diagram.png
│   └── use-case-diagram.png
├── php-translator/
│   ├── index.php
│   ├── view.php
│   ├── style.css
│   └── composer.json
│
├── python-translator/
│   └── main.py
│
├── TranslatorResource/
│   ├── pom.xml
│   └── src/
│       └── main/
│           ├── java/org/example/translatorresource/
│           │   ├── config/
│           │   │   └── SecurityConfig.java
│           │   ├── controller/
│           │   │   └── TranslatorResource.java
│           │   ├── dto/
│           │   │   ├── TranslationRequest.java
│           │   │   └── TranslationResponse.java
│           │   ├── service/
│           │   │   └── TranslationService.java
│           │   └── TranslatorResourceApplication.java
│           │
│           └── resources/
│               └── application.properties
│
└── .gitignore
```

## Getting Started

### Prerequisites

Make sure you have installed:

- Java JDK 17 or later (compatible with your Spring Boot version).
- Maven.
- Node.js and npm.
- Python 3.
- PHP and Composer.
- Android Studio or an Android device/emulator (for mobile testing).
- Google Chrome.
- A Groq API key.

### 1. Clone the Repository

```bash
git clone https://github.com/El-AlamiYassine/LLM-powered-RESTful-Web-Service.git

cd LLM-powered-RESTful-Web-Service
```

### 2. Configure the Backend

Navigate to the backend directory:

```bash
cd TranslatorResource
```

Configure your Groq API key and authentication credentials in `src/main/resources/application.properties`.

Example:

```properties
server.port=8080

groq.api.key=${GROQ_API_KEY}
```

Set the environment variable containing your API key before starting the application.

**Windows PowerShell:**

```powershell
$env:GROQ_API_KEY="your_groq_api_key"
```

Run the application:

```bash
./mvnw spring-boot:run
```

On Windows:

```bash
mvnw.cmd spring-boot:run
```

The backend will be available at:

```text
http://localhost:8080
```

### 3. Test the REST API

You can test the translation endpoint using Postman, cURL, or Thunder Client.

Example request:

```http
POST http://localhost:8080/api/translate
```

Headers:

```text
Content-Type: application/json
Authorization: Basic <your_credentials>
```

Request body:

```json
{
    "text": "Hello, how are you?"
}
```

Example response:

```json
{
    "original": "Hello, how are you?",
    "translation": "..."
}
```

The translated text is returned in Moroccan Darija.

### 4. Run the Chrome Extension

1. Open Google Chrome.
2. Navigate to `chrome://extensions/`.
3. Enable Developer Mode.
4. Click on **Load unpacked**.
5. Select the `chrome-translator-extension` directory.
6. Open any webpage.
7. Select a text and right-click.
8. Choose **Translate to Darija**.
9. View the translation in the Chrome side panel.

### 5. Run the PHP Client

Navigate to the PHP directory:

```bash
cd php-translator
```

Install dependencies if required:

```bash
composer install
```

Start the PHP development server:

```bash
php -S localhost:8000
```

Open the application:

```text
http://localhost:8000
```

### 6. Run the Python Client

Navigate to the Python directory:

```bash
cd python-translator
```

Install the required dependencies if applicable:

```bash
pip install requests
```

Run:

```bash
python main.py
```

### 7. Run the React Native Mobile Application

Navigate to the mobile application directory:

```bash
cd DarijaTranslator
```

Install dependencies:

```bash
npm install
```

Start Expo:

```bash
npx expo start
```

Follow the Expo instructions to run the application on an emulator or physical device.

**Note:** When testing on a physical device, replace `localhost` in the API URL with your computer's local network IP address.

## Security

The backend uses Basic Authentication to protect access to the translation endpoint.

Client applications must provide valid authentication credentials when sending requests.

**Important security recommendations:**
- Never commit API keys or passwords to GitHub.
- Store sensitive configuration values in environment variables.
- Use HTTPS when deploying the application.
- Avoid exposing credentials in client-side source code.

## Future Improvements

- Support for additional languages and dialects.
- Improved translation accuracy and context understanding.
- Conversation history and translation management.
- More advanced voice-to-voice translation.
- Cloud deployment of the REST API.
- User authentication and authorization management.

## Author

**Yassine El Alami**

Software Engineering Student | Master's Student in Web Intelligence and Data Science (WISD)

