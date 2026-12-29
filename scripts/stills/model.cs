using System.Windows;
partial class Shell {
 [STAThread] public static void Main(){
  Home=GetFullPath("profile");Directory.CreateDirectory(Home);
  SQLitePCL.raw.SetProvider(new SQLitePCL.SQLite3Provider_winsqlite3());
  var app=new Application();
  app.Resources.MergedDictionaries.Add(new ResourceDictionary{Source=new Uri("/ModelStudio;component/Dropdown.xaml",UriKind.Relative)});
  using var engine=new Engine(new Store(GetFullPath("demo")),new Demo(Home));
  var w=new Shell(engine,Home);
  var labels=new[]{"山のジオラマ","夕焼けの海","滝と水辺","花畑","雪山","海辺の風景","星空","紅葉","丘の風景"};
  var states=new[]{"待機中","待機中","生成中","ダウンロード中","最適化中","一時停止","待機中","生成失敗","待機中"};
  w.S.Jobs=labels.Select((n,i)=>new Job{Name=n,Source=GetFullPath(i+".jpg"),Status=states[i],Progress=i==2?48:0}).ToList();
  foreach(var p in new[]{0,1,2,8}){
   w.Go(p);System.Threading.Thread.Sleep(400);w.Dispatcher.Invoke(()=>{},System.Windows.Threading.DispatcherPriority.ApplicationIdle);w.status.Text="模擬テスト";Snap.Save(w,"page"+p,1440,960);
  }
  w.S.Jobs[0].Status="完了";w.S.Jobs[0].Output="saved";w.Go(2);
  foreach(var i in new[]{1,2}){w.SetScope(i);Snap.Save(w,"scope"+i,1440,960);}
 }
}
