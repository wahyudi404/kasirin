<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Category extends Model { protected $guarded=[]; protected $casts=['is_sample'=>'boolean']; public function products(){return $this->hasMany(Product::class);} }
