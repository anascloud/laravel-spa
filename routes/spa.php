<?php

use Anascloud\LaravelSpa\Http\Controllers\SpaAssetController;
use Illuminate\Support\Facades\Route;

Route::get('_spa/spa.js', SpaAssetController::class)->name('spa.asset');
