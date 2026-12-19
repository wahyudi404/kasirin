<?php
namespace App\Console\Commands;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
class ResetAdminPassword extends Command
{
 protected $signature='kasirin:reset-admin-password {password? : New admin password}';
 protected $description='Reset the Kasirin admin password from the server';
 public function handle(): int
 {
  $password=$this->argument('password') ?: $this->secret('New admin password');
  if(!$password || strlen($password)<4){ $this->error('Password must be at least 4 characters.'); return self::FAILURE; }
  $admin=User::where('username','admin')->first();
  if(!$admin){ $this->error('Admin account not found. Run php artisan db:seed first.'); return self::FAILURE; }
  $admin->update(['password'=>Hash::make($password)]);
  $this->info('Admin password has been reset.');
  return self::SUCCESS;
 }
}
