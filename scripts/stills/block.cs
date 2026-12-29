using System;
using System.Linq;
using System.Windows;
using System.Windows.Media;
namespace BlockStudio {
 internal sealed partial class MainWindow {
 [STAThread] public static void Main(){
  var a=new Application();
  var w=new MainWindow(null,null,null);
  var names=new[]{"Sky Chat","Garden Stories","Pocket News","Puzzle Time","Weekend Café","Cloud Cinema","Blue Bird","Forest Radio"};
  var rows=names.Select((n,i)=>new Row{Id=i.ToString(),Name=n,Mode="日次利用枠",Target=n.Split(' ')[0].ToLower()+".example",Status=i%3==0?"ブロック中":"利用可能",Policy="待機時間",Daily=(i+1)*10+" 分",Used=i+" 分",Available=(i+1)*10-i+" 分",Color=i%3==0?Brushes.OrangeRed:Brushes.Teal}).ToArray();
  w.list.ItemsSource=rows;Snap.Save(w,"web");
  w.search.Text="Sky"; w.list.ItemsSource=rows.Take(1);Snap.Save(w,"search");
  w.tabs.SelectedIndex=1;
  w.appList.ItemsSource=rows.Select(x=>new AppRow{Id=x.Id,Name=x.Name,Mode="日次利用枠",Policy="待機時間",Status=x.Status,Target=x.Name+".exe",DailyLimit=x.Daily,Used=x.Used,Available=x.Available}).ToArray();
  Snap.Save(w,"apps");
  w.tabs.SelectedIndex=2;
  w.statsRange=new[]{DateTime.Today,DateTime.Today};
  var day=new UsageDay{Date=UsageStatistics.Day(DateTime.Today)};
  for(int i=0;i<5;i++)day.Records[i.ToString()]=new UsageRecord{Name=names[i],Measured=TimeSpan.FromMinutes(30-5*i).Ticks};
  w.statsWeb=new[]{day};
  w.RenderStatistics();Snap.Save(w,"stats");
  w.tabs.SelectedIndex=0;
  var d=new Dialog(null,"Sky Chat の利用制限","保存",520);
  DailyControls(d,30,15,false);
  d.Check("禁止時間帯を使う",true);d.Check("禁止時間帯のみ制限する",false);d.Check("手動ブロックを維持する",false);
  w.ScheduleEditor(d,new[]{new WeeklyWindow{Days=31,Start=540,End=1020}});
  Snap.Save(d,"time",560,720);
  Theme.Apply(w,true);w.tabs.Background=w.Background;w.tabs.Foreground=w.Foreground;w.search.Clear();w.list.ItemsSource=rows;Snap.Save(w,"night");
 }
 }
}
