<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Setting extends Model { protected $guarded=[]; public static function get(string $k, $d=null){ return static::where('key',$k)->value('value') ?? $d; } public static function put(string $k,$v): void { static::updateOrCreate(['key'=>$k],['value'=>(string)$v]); } }
