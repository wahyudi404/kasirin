<?php
namespace Tests\Feature;
use App\Models\Category;
use App\Models\Product;
use App\Models\Setting;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class KasirinTest extends TestCase
{
 use RefreshDatabase;
 private User $admin; private User $cashier; private Product $product;
 protected function setUp(): void {
  parent::setUp();
  $this->admin=User::create(['name'=>'Admin','username'=>'admin','role'=>'admin','password'=>Hash::make('admin')]);
  $this->cashier=User::create(['name'=>'Cashier','username'=>'kasir','role'=>'cashier','password'=>Hash::make('kasir')]);
  Setting::put('store_name','Kasirin'); Setting::put('tax_percent',10);
  $cat=Category::create(['name'=>'Coffee']);
  $this->product=Product::create(['name'=>'Cappuccino','category_id'=>$cat->id,'barcode'=>'123',
   'cost_price'=>11000,'sell_price'=>22000,'stock'=>10,'min_stock'=>2,'active'=>true]);
 }
 public function test_login_username_password_and_wrong_password(): void {
  $this->post('/login',['username'=>'admin','password'=>'wrong'])->assertSessionHasErrors('username');
  $this->post('/login',['username'=>'admin','password'=>'admin'])->assertRedirect('/');
  $this->assertAuthenticatedAs($this->admin);
 }
 public function test_admin_creates_and_deletes_cashier_but_cannot_change_cashier_password(): void {
  $this->actingAs($this->admin)->post('/accounts',['name'=>'Sari','username'=>'sari','password'=>'secret'])->assertRedirect();
  $sari=User::where('username','sari')->first(); $this->assertNotNull($sari);
  $this->assertTrue(Hash::check('secret',$sari->password));
  // No endpoint exists for admin to set another account password.
  $this->actingAs($this->admin)->put("/accounts/{$sari->id}/password",['password'=>'hacked'])->assertStatus(404);
  $this->assertTrue(Hash::check('secret',$sari->fresh()->password));
  $this->actingAs($this->admin)->delete("/accounts/{$this->admin->id}")->assertStatus(422);
  $this->actingAs($this->admin)->delete("/accounts/{$sari->id}")->assertRedirect();
  $this->assertNull(User::find($sari->id));
 }
 public function test_each_account_changes_own_password(): void {
  $this->actingAs($this->cashier)->put('/password',['current_password'=>'kasir','password'=>'newpass','password_confirmation'=>'newpass'])->assertRedirect();
  $this->assertTrue(Hash::check('newpass',$this->cashier->fresh()->password));
  $this->actingAs($this->admin)->put('/password',['current_password'=>'admin','password'=>'admin2','password_confirmation'=>'admin2'])->assertRedirect();
  $this->assertTrue(Hash::check('admin2',$this->admin->fresh()->password));
 }
 public function test_split_payment_checkout_reduces_stock_and_cancel_returns_it(): void {
  // 2 x 22000 = 44000, tax 4400, total 48400. Split QRIS 20000 + cash 30000 = 50000, change 1600.
  $this->actingAs($this->cashier)->post('/transactions',[
   'items'=>[['product_id'=>$this->product->id,'qty'=>2]],'discount'=>0,
   'payments'=>[['method'=>'qris','amount'=>20000],['method'=>'cash','amount'=>30000]],
  ])->assertRedirect();
  $this->assertSame(8,$this->product->fresh()->stock);
  $tx=Transaction::first();
  $this->assertSame(48400,(int)$tx->total); $this->assertSame(1600,(int)$tx->change_amount);
  $this->assertSame('kasir',$tx->cashier_username); $this->assertSame(2,$tx->payments()->count());
  $this->actingAs($this->cashier)->post("/transactions/{$tx->id}/cancel")->assertRedirect();
  $this->assertSame(10,$this->product->fresh()->stock);
  $this->assertSame('cancelled',$tx->fresh()->status);
 }
 public function test_cashier_only_sees_own_transactions_and_admin_filters(): void {
  foreach([[$this->admin,'admin'],[$this->cashier,'kasir']] as [$u,$name]){
   $this->actingAs($u)->post('/transactions',['items'=>[['product_id'=>$this->product->id,'qty'=>1]],
    'payments'=>[['method'=>'cash','amount'=>30000]]]);
  }
  $csv=$this->actingAs($this->cashier)->get('/transactions/export')->streamedContent();
  $this->assertStringContainsString('kasir',$csv);
  $this->assertStringNotContainsString(',admin,',$csv);
  $csvAdmin=$this->actingAs($this->admin)->get('/transactions/export?cashier=kasir')->streamedContent();
  $this->assertStringContainsString('kasir',$csvAdmin);
  $this->assertStringNotContainsString(',admin,',$csvAdmin);
  // Cashier cannot cancel admin transaction.
  $adminTx=Transaction::where('cashier_username','admin')->first();
  $this->actingAs($this->cashier)->post("/transactions/{$adminTx->id}/cancel")->assertForbidden();
 }
 public function test_reports_and_settings_admin_only_backend(): void {
  $this->actingAs($this->cashier)->get('/reports')->assertForbidden();
  $this->actingAs($this->cashier)->get('/reports/export')->assertForbidden();
  $this->actingAs($this->cashier)->put('/settings',['store_name'=>'X','tax_percent'=>5])->assertForbidden();
  $this->actingAs($this->cashier)->post('/accounts',['name'=>'X','username'=>'x','password'=>'secret'])->assertForbidden();
  $this->actingAs($this->admin)->get('/reports')->assertOk();
 }
 public function test_product_crud_and_pagination(): void {
  for($i=0;$i<25;$i++) Product::create(['name'=>"Item $i",'cost_price'=>100,'sell_price'=>200,'stock'=>5,'min_stock'=>1,'active'=>true]);
  $res=$this->actingAs($this->admin)->get('/products');
  $res->assertOk();
  $props=$res->viewData('page')['props'];
  $this->assertCount(20,$props['products']); $this->assertSame(26,$props['pagination']['total']);
  $this->actingAs($this->admin)->post('/products',['name'=>'New','barcode'=>'999','cost_price'=>1,'sell_price'=>2,'stock'=>3,'min_stock'=>1,'active'=>true])->assertRedirect();
  $new=Product::where('name','New')->first();
  $this->actingAs($this->admin)->put("/products/{$new->id}",['name'=>'Newer','barcode'=>'999','cost_price'=>1,'sell_price'=>3,'stock'=>4,'min_stock'=>1,'active'=>true])->assertRedirect();
  $this->assertSame('Newer',$new->fresh()->name);
  $this->actingAs($this->admin)->post("/products/{$new->id}/stock",['delta'=>6])->assertRedirect();
  $this->assertSame(10,$new->fresh()->stock);
  $this->actingAs($this->admin)->delete("/products/{$new->id}")->assertRedirect();
  $this->assertNull(Product::find($new->id));
 }
 public function test_transactions_pagination_and_csv_all_filtered(): void {
  for($i=0;$i<25;$i++){
   Transaction::create(['code'=>"TRX-T-$i",'user_id'=>$this->admin->id,'cashier_username'=>'admin',
    'subtotal'=>100,'tax'=>10,'total'=>110,'cost_total'=>50,'paid'=>110,'status'=>'completed']);
  }
  $res=$this->actingAs($this->admin)->get('/transactions');
  $props=$res->viewData('page')['props'];
  $this->assertCount(20,$props['transactions']); $this->assertSame(25,$props['summary']['count']);
  $csv=$this->actingAs($this->admin)->get('/transactions/export')->streamedContent();
  $this->assertSame(26,count(array_filter(explode("\n",trim($csv)))));
 }
 public function test_seeder_creates_clean_install_without_sample_data(): void {
  Transaction::query()->delete(); Product::query()->delete(); Category::query()->delete();
  User::query()->delete(); Setting::query()->delete();
  $this->seed();
  $admin=User::where('username','admin')->first();
  $this->assertNotNull($admin);
  $this->assertTrue(Hash::check('admin',$admin->password));
  $this->assertSame(0,Product::count());
  $this->assertSame(0,Category::count());
  $this->assertSame(0,Transaction::count());
  $this->assertSame('Kasirin',Setting::get('store_name'));
 }
}
