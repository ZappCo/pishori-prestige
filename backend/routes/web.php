<?php

use Illuminate\Support\Facades\Route;

Route::get('/', fn () => redirect()->away(env('FRONTEND_URL', 'http://localhost:3000')));
