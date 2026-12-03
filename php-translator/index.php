<?php

require_once __DIR__ . '/vendor/autoload.php';

$dotenv = Dotenv\Dotenv::createImmutable(__DIR__);
$dotenv->load();

// Variables d'environnement
$username = $_ENV['APP_USERNAME'] ?? '';
$password = $_ENV['APP_PASSWORD'] ?? '';
$apiUrl   = $_ENV['API_URL'] ?? '';

$text   = "";
$result = "";
$error  = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $text = trim($_POST["text"] ?? "");

    if ($text === "") {
        $error = "Please enter some text.";
    } elseif (!$username || !$password || !$apiUrl) {
        $error = "Authentication configuration missing.";
    } else {
        $ch = curl_init($apiUrl);

        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => json_encode(["text" => $text]),
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER     => [
                "Content-Type: application/json",
                "Accept: application/json",
            ],
            CURLOPT_USERPWD        => $username . ":" . $password,
            CURLOPT_TIMEOUT        => 60,
        ]);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

        if ($response === false) {
            $error = curl_error($ch);
        } else {
            $json = json_decode($response, true);

            if ($httpCode === 200 && isset($json["translation"])) {
                $result = $json["translation"];
            } else {
                $error = "API Error (HTTP $httpCode): " . $response;
            }
        }

        curl_close($ch);
    }
}

// Affichage de la vue
require __DIR__ . '/view.php';