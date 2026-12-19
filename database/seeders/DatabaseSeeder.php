<?php
namespace Database\Seeders;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
 public function run(): void
 {
  // Clean install: only the default admin account and store settings.
  // No products, categories, or transactions are created.
  User::updateOrCreate(['username'=>'admin'],[
   'name'=>'Admin','role'=>'admin','password'=>Hash::make('admin')]);
  Setting::put('store_name', Setting::get('store_name','Kasirin'));
  Setting::put('tax_percent', Setting::get('tax_percent',10));
 }
}
