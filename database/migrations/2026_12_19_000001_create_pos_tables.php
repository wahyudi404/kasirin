<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up(): void {
  Schema::table('users', function (Blueprint $t) {
   $t->string('username')->unique()->nullable();
   $t->string('role')->default('cashier');
  });
  // email not used: make nullable via recreate not needed for sqlite fresh installs handled in users migration edit
  Schema::create('categories', function (Blueprint $t) { $t->id(); $t->string('name'); $t->boolean('is_sample')->default(false); $t->timestamps(); });
  Schema::create('products', function (Blueprint $t) {
   $t->id(); $t->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
   $t->string('name'); $t->string('barcode')->nullable()->unique();
   $t->unsignedBigInteger('cost_price')->default(0); $t->unsignedBigInteger('sell_price')->default(0);
   $t->integer('stock')->default(0); $t->integer('min_stock')->default(0);
   $t->boolean('active')->default(true); $t->boolean('is_sample')->default(false); $t->timestamps();
  });
  Schema::create('transactions', function (Blueprint $t) {
   $t->id(); $t->string('code')->unique(); $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
   $t->string('cashier_username')->nullable();
   $t->unsignedBigInteger('subtotal')->default(0); $t->unsignedBigInteger('discount')->default(0);
   $t->unsignedBigInteger('tax')->default(0); $t->unsignedBigInteger('total')->default(0);
   $t->unsignedBigInteger('cost_total')->default(0); $t->unsignedBigInteger('paid')->default(0);
   $t->unsignedBigInteger('change_amount')->default(0);
   $t->string('status')->default('completed'); $t->boolean('is_sample')->default(false); $t->timestamps();
  });
  Schema::create('transaction_items', function (Blueprint $t) {
   $t->id(); $t->foreignId('transaction_id')->constrained()->cascadeOnDelete();
   $t->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
   $t->string('product_name'); $t->unsignedBigInteger('cost_price')->default(0);
   $t->unsignedBigInteger('sell_price')->default(0); $t->integer('qty'); $t->unsignedBigInteger('line_total')->default(0); $t->timestamps();
  });
  Schema::create('transaction_payments', function (Blueprint $t) {
   $t->id(); $t->foreignId('transaction_id')->constrained()->cascadeOnDelete();
   $t->string('method'); $t->unsignedBigInteger('amount')->default(0); $t->timestamps();
  });
  Schema::create('settings', function (Blueprint $t) { $t->id(); $t->string('key')->unique(); $t->string('value')->nullable(); $t->timestamps(); });
 }
 public function down(): void {
  Schema::dropIfExists('settings'); Schema::dropIfExists('transaction_payments');
  Schema::dropIfExists('transaction_items'); Schema::dropIfExists('transactions');
  Schema::dropIfExists('products'); Schema::dropIfExists('categories');
  Schema::table('users', function (Blueprint $t) { $t->dropColumn(['username','role']); });
 }
};
