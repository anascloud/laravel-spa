<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>{{ $title }} | Laravel SPA</title>
    <meta name="description" content="{{ $title }} page">
    <meta property="og:title" content="{{ $title }}">
    <link rel="stylesheet" href="/css/app.css">
</head>
<body>
    <div data-spa-root id="app">
        <h1>{{ $title }}</h1>
        <a href="/about">About</a>
    </div>
</body>
</html>
