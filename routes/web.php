<?php
use App\Http\Controllers\AuthController;
use App\Http\Controllers\PosController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function(){
 Route::get('/login',[AuthController::class,'show'])->name('login');
 Route::post('/login',[AuthController::class,'login']);
});
Route::middleware('auth')->group(function(){
 Route::post('/logout',[AuthController::class,'logout']);
 Route::get('/',[PosController::class,'dashboard']);
 Route::get('/checkout',[PosController::class,'checkout']);
 Route::get('/products',[PosController::class,'products']);
 Route::get('/transactions',[PosController::class,'transactions']);
 Route::get('/transactions/export',[PosController::class,'exportTransactions']);
 Route::get('/reports',[PosController::class,'reports']);
 Route::get('/reports/export',[PosController::class,'exportReport']);
 Route::get('/settings',[PosController::class,'settingsPage']);
 Route::post('/transactions',[PosController::class,'storeTransaction']);
 Route::post('/transactions/{transaction}/cancel',[PosController::class,'cancelTransaction']);
 Route::post('/products',[PosController::class,'storeProduct']);
 Route::put('/products/{product}',[PosController::class,'updateProduct']);
 Route::delete('/products/{product}',[PosController::class,'destroyProduct']);
 Route::post('/products/{product}/stock',[PosController::class,'adjustStock']);
 Route::post('/categories',[PosController::class,'storeCategory']);
 Route::put('/categories/{category}',[PosController::class,'updateCategory']);
 Route::delete('/categories/{category}',[PosController::class,'destroyCategory']);
 Route::put('/settings',[PosController::class,'updateSettings']);
 Route::post('/accounts',[PosController::class,'storeAccount']);
 Route::delete('/accounts/{user}',[PosController::class,'destroyAccount']);
 Route::put('/password',[PosController::class,'changePassword']);
 Route::delete('/sample-data',[PosController::class,'deleteSampleData']);
});
