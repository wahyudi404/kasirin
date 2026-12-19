<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Product extends Model { protected $guarded=[]; protected $casts=['active'=>'boolean','is_sample'=>'boolean']; public function category(){return $this->belongsTo(Category::class);} }
