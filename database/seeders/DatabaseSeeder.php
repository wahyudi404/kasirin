<?php
namespace Database\Seeders;
use App\Models\Category;
use App\Models\Product;
use App\Models\Setting;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
 public function run(): void
 {
  $admin = User::updateOrCreate(['username'=>'admin'],[
   'name'=>'Admin','role'=>'admin','password'=>Hash::make('admin')]);
  Setting::put('store_name', Setting::get('store_name','Kasirin'));
  Setting::put('tax_percent', Setting::get('tax_percent',10));
  if (Product::where('is_sample',true)->exists()) return;

  $cats=[];
  foreach(['Coffee','Drinks','Food','Dessert','Other'] as $name)
   $cats[$name]=Category::create(['name'=>$name,'is_sample'=>true]);

  // Sample cafe/store products. Prices in Rupiah.
  $rows=[
   ['Iced Milk Coffee','Coffee',9000,18000,47,10],['Americano','Coffee',7000,15000,40,10],
   ['Cappuccino','Coffee',11000,22000,32,8],['Cafe Latte','Coffee',12000,24000,28,8],
   ['Matcha Latte','Drinks',13000,25000,24,8],['Sweet Iced Tea','Drinks',3000,8000,60,15],
   ['Lemon Tea','Drinks',5000,12000,35,10],['Avocado Juice','Drinks',12000,20000,18,8],
   ['Mineral Water 600ml','Drinks',2500,6000,73,20],['Chocolate Toast','Food',8000,16000,22,8],
   ['French Fries','Food',9000,17000,30,10],['Smashed Chicken Rice','Food',13000,22000,26,8],
   ['Butter Croissant','Food',10000,20000,16,6],['Special Fried Noodles','Food',12000,21000,23,8],
   ['Cheese Fried Banana','Food',7000,15000,20,8],['Cheesecake Slice','Dessert',16000,30000,4,6],
   ['Baked Brownies','Dessert',9000,18000,18,6],['Sugar Donut','Dessert',5000,10000,26,8],
   ['Arabica Coffee Beans 200g','Other',55000,85000,5,10],['UHT Milk 1L','Other',14000,21000,8,12],
  ];
  $products=[];
  foreach($rows as $i=>$r){
   $products[]=Product::create(['name'=>$r[0],'category_id'=>$cats[$r[1]]->id,'cost_price'=>$r[2],
    'sell_price'=>$r[3],'stock'=>$r[4],'min_stock'=>$r[5],'active'=>true,'is_sample'=>true,
    'barcode'=>'899100200'.str_pad((string)(1000+$i*7),4,'0',STR_PAD_LEFT)]);
  }
  // Deterministic sample transactions over the last 14 days.
  $methods=['qris','cash','qris','cash','debit','cash','qris','transfer'];
  mt_srand(20261219);
  for($day=13;$day>=0;$day--){
   $count=8+mt_rand(0,8);
   for($n=1;$n<=$count;$n++){
    $when=now()->startOfDay()->subDays($day)->addMinutes(420+$n*37+mt_rand(0,20));
    if($when->isFuture()) $when=now()->subMinutes(($count-$n)*11+3);
    $itemCount=1+mt_rand(0,2); $subtotal=0;$cost=0;$lines=[];
    for($k=0;$k<$itemCount;$k++){
     $p=$products[mt_rand(0,count($products)-1)]; $qty=1+mt_rand(0,2);
     $subtotal+=$p->sell_price*$qty; $cost+=$p->cost_price*$qty;
     $lines[]=['product_id'=>$p->id,'product_name'=>$p->name,'cost_price'=>$p->cost_price,
      'sell_price'=>$p->sell_price,'qty'=>$qty,'line_total'=>$p->sell_price*$qty];
    }
    $tax=(int)round($subtotal*0.10); $total=$subtotal+$tax;
    $method=$methods[mt_rand(0,count($methods)-1)];
    $paid=$method==='cash' ? (int)(ceil($total/5000)*5000) : $total;
    $tx=Transaction::create(['code'=>'TRX-'.$when->format('Ymd').'-'.str_pad((string)$n,4,'0',STR_PAD_LEFT),
     'user_id'=>$admin->id,'cashier_username'=>'admin','subtotal'=>$subtotal,'discount'=>0,'tax'=>$tax,
     'total'=>$total,'cost_total'=>$cost,'paid'=>$paid,'change_amount'=>$paid-$total,
     'status'=>'completed','is_sample'=>true,'created_at'=>$when,'updated_at'=>$when]);
    foreach($lines as $l) $tx->items()->create($l);
    $tx->payments()->create(['method'=>$method,'amount'=>$paid]);
   }
  }
 }
}
