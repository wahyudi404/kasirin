<?php
namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use App\Models\Setting;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class PosController extends Controller
{
    private function settings(): array
    {
        return [
            'storeName' => Setting::get('store_name', 'Kasirin'),
            'taxPercent' => (float) Setting::get('tax_percent', 10),
            'samplePresent' => Product::where('is_sample', true)->exists() || Transaction::where('is_sample', true)->exists(),
        ];
    }

    private function productArray($p): array
    {
        return ['id'=>$p->id,'name'=>$p->name,'barcode'=>$p->barcode,'categoryId'=>$p->category_id,
            'categoryName'=>$p->category?->name,'costPrice'=>(int)$p->cost_price,'sellPrice'=>(int)$p->sell_price,
            'stock'=>(int)$p->stock,'minStock'=>(int)$p->min_stock,'active'=>(bool)$p->active,'isSample'=>(bool)$p->is_sample];
    }

    private function base(Request $request): array
    {
        $user = $request->user();
        return [
            'user' => ['id'=>$user->id,'name'=>$user->name,'username'=>$user->username,'role'=>$user->role],
            'settings' => $this->settings(),
            'categories' => Category::orderBy('name')->get()->map(fn($c)=>['id'=>$c->id,'name'=>$c->name,'isSample'=>(bool)$c->is_sample])->all(),
            'lowStock' => Product::where('active',true)->whereColumn('stock','<=','min_stock')->orderBy('stock')->limit(20)
                ->get()->map(fn($p)=>['id'=>$p->id,'name'=>$p->name,'stock'=>(int)$p->stock,'minStock'=>(int)$p->min_stock])->all(),
            'flash' => ['success'=>session('success'),'receipt'=>session('receipt')],
        ];
    }

    private function visibleTransactions(Request $request)
    {
        $q = Transaction::query();
        if (!$request->user()->isAdmin()) $q->where('user_id', $request->user()->id);
        return $q;
    }

    public function dashboard(Request $request)
    {
        $user = $request->user();
        $today = now()->startOfDay();
        $from = $today->copy()->subDays(6);
        $prevFrom = $today->copy()->subDays(13);
        $prevTo = $today->copy()->subDays(7)->endOfDay();
        $scope = fn() => $this->visibleTransactions($request)->where('status','completed');
        $cur = $scope()->whereBetween('created_at',[$from, now()])->get();
        $prev = $scope()->whereBetween('created_at',[$prevFrom,$prevTo])->get();
        $pct = function($a,$b){ if($b==0) return $a>0?100.0:0.0; return round((($a-$b)/$b)*100,1); };
        $sum = fn($c,$f)=>(int)$c->sum($f);
        $daily = [];
        for($i=6;$i>=0;$i--){ $d=$today->copy()->subDays($i);
            $rows=$cur->filter(fn($t)=>$t->created_at->isSameDay($d));
            $daily[]=['date'=>$d->toDateString(),'label'=>$d->format('D'),'orders'=>$rows->count(),'revenue'=>(int)$rows->sum('total')];
        }
        $ids = $cur->pluck('id');
        $top = DB::table('transaction_items')->whereIn('transaction_id',$ids)
            ->select('product_name as name', DB::raw('SUM(qty) as qty'), DB::raw('SUM(line_total) as revenue'))
            ->groupBy('product_name')->orderByDesc('qty')->limit(5)->get()
            ->map(fn($r)=>['name'=>$r->name,'qty'=>(int)$r->qty,'revenue'=>(int)$r->revenue])->all();
        $methods = [];
        foreach(['qris','cash','debit','transfer'] as $m){
            $rows = DB::table('transaction_payments')->whereIn('transaction_id',$ids)->where('method',$m)->get();
            $methods[]=['method'=>$m,'count'=>$rows->count(),'amount'=>(int)$rows->sum('amount')];
        }
        $recent = $this->visibleTransactions($request)->with('items')->latest()->limit(6)->get()
            ->map(fn($t)=>['id'=>$t->id,'code'=>$t->code,'firstItem'=>$t->items->first()?->product_name ?? '-',
                'total'=>(int)$t->total,'status'=>$t->status,'createdAt'=>$t->created_at->toIso8601String()])->all();
        $todayRows = $cur->filter(fn($t)=>$t->created_at->isToday());
        $isAdmin = $user->isAdmin();
        return Inertia::render('App', array_merge($this->base($request), [
            'view'=>'dashboard',
            'dashboard'=>[
                'cards'=>[
                    'revenue'=>$sum($cur,'total'),'revenuePct'=>$pct($sum($cur,'total'),$sum($prev,'total')),
                    'cost'=>$isAdmin?$sum($cur,'cost_total'):null,'costPct'=>$pct($sum($cur,'cost_total'),$sum($prev,'cost_total')),
                    'profit'=>$isAdmin?$sum($cur,'total')-$sum($cur,'cost_total'):null,
                    'profitPct'=>$pct($sum($cur,'total')-$sum($cur,'cost_total'),$sum($prev,'total')-$sum($prev,'cost_total')),
                    'transactions'=>$cur->count(),'transactionsPct'=>$pct($cur->count(),$prev->count()),
                ],
                'daily'=>$daily,'topProducts'=>$top,'paymentMethods'=>$methods,'recent'=>$recent,
                'today'=>['transactions'=>$todayRows->count(),'revenue'=>(int)$todayRows->sum('total')],
                'totalProducts'=>Product::count(),'totalCategories'=>Category::count(),
            ],
        ]));
    }

    public function checkout(Request $request)
    {
        return Inertia::render('App', array_merge($this->base($request), [
            'view'=>'checkout',
            'products'=>Product::with('category')->where('active',true)->orderBy('name')->get()->map(fn($p)=>$this->productArray($p))->all(),
            'query'=>$request->query('q',''),
        ]));
    }

    public function products(Request $request)
    {
        $q = Product::with('category');
        if($s=$request->query('search')) $q->where(fn($w)=>$w->where('name','like',"%$s%")->orWhere('barcode','like',"%$s%"));
        if($c=$request->query('category')) $q->where('category_id',$c);
        if($request->query('status')==='active') $q->where('active',true);
        if($request->query('status')==='inactive') $q->where('active',false);
        $page = $q->orderBy('name')->paginate(20)->withQueryString();
        return Inertia::render('App', array_merge($this->base($request), [
            'view'=>'products',
            'products'=>collect($page->items())->map(fn($p)=>$this->productArray($p))->all(),
            'pagination'=>['page'=>$page->currentPage(),'lastPage'=>$page->lastPage(),'total'=>$page->total(),'perPage'=>20],
            'filters'=>['search'=>$request->query('search',''),'category'=>$request->query('category',''),'status'=>$request->query('status','')],
        ]));
    }

    private function transactionQuery(Request $request)
    {
        $q = $this->visibleTransactions($request)->with(['items','payments']);
        if($request->user()->isAdmin() && $request->query('cashier')) $q->where('cashier_username',$request->query('cashier'));
        if($m=$request->query('method')) $q->whereHas('payments',fn($w)=>$w->where('method',$m));
        if($s=$request->query('status')) $q->where('status',$s);
        if($request->query('from')) $q->whereDate('created_at','>=',$request->query('from'));
        if($request->query('to')) $q->whereDate('created_at','<=',$request->query('to'));
        if($s=$request->query('search')) $q->where(fn($w)=>$w->where('code','like',"%$s%")
            ->orWhereHas('items',fn($i)=>$i->where('product_name','like',"%$s%")));
        return $q->latest();
    }

    private function transactionArray($t): array
    {
        return ['id'=>$t->id,'code'=>$t->code,'cashier'=>$t->cashier_username,'status'=>$t->status,
            'subtotal'=>(int)$t->subtotal,'discount'=>(int)$t->discount,'tax'=>(int)$t->tax,'total'=>(int)$t->total,
            'paid'=>(int)$t->paid,'change'=>(int)$t->change_amount,'createdAt'=>$t->created_at->toIso8601String(),
            'items'=>$t->items->map(fn($i)=>['name'=>$i->product_name,'qty'=>(int)$i->qty,'sellPrice'=>(int)$i->sell_price,'lineTotal'=>(int)$i->line_total])->all(),
            'payments'=>$t->payments->map(fn($p)=>['method'=>$p->method,'amount'=>(int)$p->amount])->all()];
    }

    public function transactions(Request $request)
    {
        $all = $this->transactionQuery($request)->get();
        $page = $this->transactionQuery($request)->paginate(20)->withQueryString();
        $completed = $all->where('status','completed');
        return Inertia::render('App', array_merge($this->base($request), [
            'view'=>'transactions',
            'transactions'=>collect($page->items())->map(fn($t)=>$this->transactionArray($t))->all(),
            'pagination'=>['page'=>$page->currentPage(),'lastPage'=>$page->lastPage(),'total'=>$page->total(),'perPage'=>20],
            'summary'=>['count'=>$all->count(),'revenue'=>(int)$completed->sum('total'),'cancelled'=>$all->where('status','cancelled')->count()],
            'cashiers'=>$request->user()->isAdmin()?User::orderBy('username')->pluck('username')->all():[],
            'filters'=>['search'=>$request->query('search',''),'cashier'=>$request->query('cashier',''),'method'=>$request->query('method',''),
                'status'=>$request->query('status',''),'from'=>$request->query('from',''),'to'=>$request->query('to','')],
        ]));
    }

    public function exportTransactions(Request $request)
    {
        $rows = $this->transactionQuery($request)->get();
        return response()->streamDownload(function() use ($rows){
            $out=fopen('php://output','w');
            fputcsv($out,['Code','Date','Cashier','Status','Subtotal','Discount','Tax','Total','Paid','Change','Payments','Items']);
            foreach($rows as $t){
                fputcsv($out,[$t->code,$t->created_at->toDateTimeString(),$t->cashier_username,$t->status,$t->subtotal,$t->discount,$t->tax,$t->total,$t->paid,$t->change_amount,
                    $t->payments->map(fn($p)=>$p->method.':'.$p->amount)->implode(' + '),
                    $t->items->map(fn($i)=>$i->product_name.' x'.$i->qty)->implode('; ')]);
            }
            fclose($out);
        }, 'kasirin-transactions.csv', ['Content-Type'=>'text/csv']);
    }

    public function reports(Request $request)
    {
        abort_unless($request->user()->isAdmin(), 403);
        $days = in_array((int)$request->query('days',7),[7,30,90]) ? (int)$request->query('days',7) : 7;
        $from = now()->startOfDay()->subDays($days-1);
        $rows = Transaction::with(['items','payments'])->where('status','completed')->where('created_at','>=',$from)->get();
        $daily=[]; for($i=$days-1;$i>=0;$i--){$d=now()->startOfDay()->subDays($i);
            $r=$rows->filter(fn($t)=>$t->created_at->isSameDay($d));
            $daily[]=['date'=>$d->toDateString(),'label'=>$days<=7?$d->format('D'):$d->format('j M'),'orders'=>$r->count(),'revenue'=>(int)$r->sum('total')];}
        $ids=$rows->pluck('id');
        $top=DB::table('transaction_items')->whereIn('transaction_id',$ids)
            ->select('product_name as name',DB::raw('SUM(qty) as qty'),DB::raw('SUM(line_total) as revenue'))
            ->groupBy('product_name')->orderByDesc('qty')->limit(10)->get()
            ->map(fn($r)=>['name'=>$r->name,'qty'=>(int)$r->qty,'revenue'=>(int)$r->revenue])->all();
        $methods=[]; foreach(['qris','cash','debit','transfer'] as $m){
            $p=DB::table('transaction_payments')->whereIn('transaction_id',$ids)->where('method',$m)->get();
            $methods[]=['method'=>$m,'count'=>$p->count(),'amount'=>(int)$p->sum('amount')];}
        return Inertia::render('App', array_merge($this->base($request), [
            'view'=>'reports','days'=>$days,
            'report'=>['revenue'=>(int)$rows->sum('total'),'cost'=>(int)$rows->sum('cost_total'),
                'profit'=>(int)$rows->sum('total')-(int)$rows->sum('cost_total'),'transactions'=>$rows->count(),
                'daily'=>$daily,'topProducts'=>$top,'paymentMethods'=>$methods],
        ]));
    }

    public function exportReport(Request $request)
    {
        abort_unless($request->user()->isAdmin(), 403);
        $days = in_array((int)$request->query('days',7),[7,30,90]) ? (int)$request->query('days',7) : 7;
        $from = now()->startOfDay()->subDays($days-1);
        $rows = Transaction::where('status','completed')->where('created_at','>=',$from)->orderBy('created_at')->get();
        return response()->streamDownload(function() use ($rows){
            $out=fopen('php://output','w'); fputcsv($out,['Date','Code','Cashier','Revenue','Cost','Profit']);
            foreach($rows as $t) fputcsv($out,[$t->created_at->toDateTimeString(),$t->code,$t->cashier_username,$t->total,$t->cost_total,$t->total-$t->cost_total]);
            fclose($out);
        }, 'kasirin-report.csv', ['Content-Type'=>'text/csv']);
    }

    public function settingsPage(Request $request)
    {
        return Inertia::render('App', array_merge($this->base($request), [
            'view'=>'settings',
            'accounts'=>$request->user()->isAdmin()
                ? User::orderBy('role')->orderBy('username')->get()->map(fn($u)=>['id'=>$u->id,'name'=>$u->name,'username'=>$u->username,'role'=>$u->role])->all()
                : [],
        ]));
    }

    public function storeTransaction(Request $request)
    {
        $data = $request->validate([
            'items'=>'required|array|min:1','items.*.product_id'=>'required|integer|exists:products,id',
            'items.*.qty'=>'required|integer|min:1','discount'=>'nullable|integer|min:0',
            'payments'=>'required|array|min:1','payments.*.method'=>'required|in:cash,qris,debit,transfer',
            'payments.*.amount'=>'required|integer|min:0',
        ]);
        $taxPercent = (float) Setting::get('tax_percent',10);
        $tx = DB::transaction(function() use ($data,$request,$taxPercent){
            $subtotal=0;$cost=0;$lines=[];
            foreach($data['items'] as $item){
                $p = Product::lockForUpdate()->findOrFail($item['product_id']);
                abort_if(!$p->active,422,'Product is inactive.');
                abort_if($p->stock < $item['qty'],422,"Not enough stock for {$p->name}.");
                $p->decrement('stock',$item['qty']);
                $line=(int)$p->sell_price*$item['qty']; $subtotal+=$line; $cost+=(int)$p->cost_price*$item['qty'];
                $lines[]=['product_id'=>$p->id,'product_name'=>$p->name,'cost_price'=>$p->cost_price,
                    'sell_price'=>$p->sell_price,'qty'=>$item['qty'],'line_total'=>$line];
            }
            $discount=min((int)($data['discount']??0),$subtotal);
            $tax=(int)round(($subtotal-$discount)*$taxPercent/100);
            $total=$subtotal-$discount+$tax;
            $paid=collect($data['payments'])->sum('amount');
            abort_if($paid<$total,422,'Payment is less than the total.');
            $seq=Transaction::whereDate('created_at',today())->count()+1;
            $code='TRX-'.now()->format('Ymd').'-'.str_pad((string)$seq,4,'0',STR_PAD_LEFT);
            while(Transaction::where('code',$code)->exists()){ $seq++; $code='TRX-'.now()->format('Ymd').'-'.str_pad((string)$seq,4,'0',STR_PAD_LEFT); }
            $tx=Transaction::create(['code'=>$code,'user_id'=>$request->user()->id,'cashier_username'=>$request->user()->username,
                'subtotal'=>$subtotal,'discount'=>$discount,'tax'=>$tax,'total'=>$total,'cost_total'=>$cost,
                'paid'=>$paid,'change_amount'=>$paid-$total,'status'=>'completed']);
            foreach($lines as $l) $tx->items()->create($l);
            foreach($data['payments'] as $pay) if($pay['amount']>0) $tx->payments()->create($pay);
            return $tx->load(['items','payments']);
        });
        return back()->with('success','Transaction saved.')->with('receipt',$this->transactionArray($tx));
    }

    public function cancelTransaction(Request $request, Transaction $transaction)
    {
        abort_unless($request->user()->isAdmin() || $transaction->user_id===$request->user()->id,403);
        DB::transaction(function() use ($transaction){
            if($transaction->status==='cancelled') return;
            foreach($transaction->items as $item) if($item->product_id) Product::where('id',$item->product_id)->increment('stock',$item->qty);
            $transaction->update(['status'=>'cancelled']);
        });
        return back()->with('success','Transaction cancelled and stock returned.');
    }

    public function storeProduct(Request $request)
    {
        $data=$this->productData($request);
        Product::create($data);
        return back()->with('success','Product added.');
    }
    public function updateProduct(Request $request, Product $product)
    {
        $product->update($this->productData($request,$product->id));
        return back()->with('success','Product updated.');
    }
    private function productData(Request $request, $ignoreId=null): array
    {
        $d=$request->validate(['name'=>'required|string|max:120','barcode'=>'nullable|string|max:64|unique:products,barcode,'.($ignoreId??'NULL'),
            'category_id'=>'nullable|integer|exists:categories,id','cost_price'=>'required|integer|min:0',
            'sell_price'=>'required|integer|min:0','stock'=>'required|integer|min:0','min_stock'=>'required|integer|min:0','active'=>'boolean']);
        $d['active']=$request->boolean('active',true);
        return $d;
    }
    public function destroyProduct(Product $product){ $product->delete(); return back()->with('success','Product deleted.'); }
    public function adjustStock(Request $request, Product $product)
    {
        $d=$request->validate(['delta'=>'required|integer']);
        $product->update(['stock'=>max(0,$product->stock+$d['delta'])]);
        return back()->with('success','Stock adjusted.');
    }
    public function storeCategory(Request $request)
    {
        Category::create($request->validate(['name'=>'required|string|max:80|unique:categories,name']));
        return back()->with('success','Category added.');
    }
    public function updateCategory(Request $request, Category $category)
    {
        $category->update($request->validate(['name'=>['required','string','max:80',Rule::unique('categories')->ignore($category->id)]]));
        return back()->with('success','Category updated.');
    }
    public function destroyCategory(Category $category){ $category->delete(); return back()->with('success','Category deleted.'); }

    public function updateSettings(Request $request)
    {
        abort_unless($request->user()->isAdmin(),403);
        $d=$request->validate(['store_name'=>'required|string|max:80','tax_percent'=>'required|numeric|min:0|max:100']);
        Setting::put('store_name',$d['store_name']); Setting::put('tax_percent',$d['tax_percent']);
        return back()->with('success','Settings saved.');
    }
    public function storeAccount(Request $request)
    {
        abort_unless($request->user()->isAdmin(),403);
        $d=$request->validate(['name'=>'required|string|max:80','username'=>'required|string|max:30|unique:users,username','password'=>'required|string|min:4']);
        User::create(['name'=>$d['name'],'username'=>$d['username'],'role'=>'cashier','password'=>Hash::make($d['password'])]);
        return back()->with('success','Cashier account created.');
    }
    public function destroyAccount(Request $request, User $user)
    {
        abort_unless($request->user()->isAdmin(),403);
        abort_if($user->isAdmin(),422,'The admin account cannot be deleted.');
        $user->delete();
        return back()->with('success','Cashier account deleted.');
    }
    public function changePassword(Request $request)
    {
        $d=$request->validate(['current_password'=>'required|string','password'=>'required|string|min:4|confirmed']);
        abort_unless(Hash::check($d['current_password'],$request->user()->password),422,'Current password is wrong.');
        $request->user()->update(['password'=>Hash::make($d['password'])]);
        return back()->with('success','Password changed.');
    }
    public function deleteSampleData(Request $request)
    {
        abort_unless($request->user()->isAdmin(),403);
        DB::transaction(function(){
            Transaction::where('is_sample',true)->delete();
            Product::where('is_sample',true)->delete();
            Category::where('is_sample',true)->whereDoesntHave('products')->delete();
        });
        return back()->with('success','Sample data deleted.');
    }
}
