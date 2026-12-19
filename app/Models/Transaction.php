<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Transaction extends Model { protected $guarded=[]; protected $casts=['is_sample'=>'boolean']; public function items(){return $this->hasMany(TransactionItem::class);} public function payments(){return $this->hasMany(TransactionPayment::class);} public function user(){return $this->belongsTo(User::class);} }
