<?php
namespace App\Http\Controllers;
use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
class AuthController extends Controller {
 public function show(Request $request){
  if($request->user()) return redirect('/');
  return Inertia::render('Login',['storeName'=>Setting::get('store_name','Kasirin')]);
 }
 public function login(Request $request){
  $d=$request->validate(['username'=>'required|string','password'=>'required|string']);
  if(!Auth::attempt(['username'=>$d['username'],'password'=>$d['password']], $request->boolean('remember'))){
   return back()->withErrors(['username'=>'Username or password is wrong.'])->onlyInput('username');
  }
  $request->session()->regenerate();
  return redirect()->intended('/');
 }
 public function logout(Request $request){
  Auth::logout(); $request->session()->invalidate(); $request->session()->regenerateToken();
  return redirect('/login');
 }
}
