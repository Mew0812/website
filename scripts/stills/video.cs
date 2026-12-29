using System.Windows;
using System.Windows.Data;
using VideoStudio.Library;
using VideoStudio.ViewModels;
using VideoStudio.Infrastructure;
namespace VideoStudio.Views;
public partial class LibraryWindow{
 [STAThread] public static void Main(){
  var app=new App();app.InitializeComponent();
  var d=new LocalData(System.IO.Path.GetFullPath("profile"));
  var db=new StudioDatabase(d.Database);
  var m=new LibraryViewModel(db,d,new FolderScanner(db,d),null!,app.Dispatcher,null!,()=>{},null!,null!);
  var labels=System.IO.File.ReadAllLines("names.txt");
  var rows=labels.Select((n,i)=>new VideoRow(new Video(i.ToString(),"demo",n+".mp4",235000000+i*24000000,192000+i*32000,i+1,78000,65000,40000,1797000000000,1798000000000,true,i%2==0),n+".mp4","",System.IO.Directory.GetCurrentDirectory())).ToList();
  foreach(var name in new[]{"すべての動画","旅の記録","自然と風景","空と海"})m.Folders.Add(new FolderNode(name,name,null,null));
  typeof(LibraryViewModel).GetProperty("Videos")!.SetValue(m,new ListCollectionView(rows));
  var w=new LibraryWindow(m,null!);
  Snap.Save(w,"list");
  w.SetTiles(true);Snap.Save(w,"tiles");
  w.TileSize.SelectedIndex=2;Snap.Save(w,"large");
  w.SearchBox.Text="海";
  typeof(LibraryViewModel).GetProperty("Videos")!.SetValue(m,new ListCollectionView(rows.Where(r=>r.Name.Contains("海")).ToList()));
  Snap.Save(w,"search");
  Snap.Save(new FilterWindow(new FilterEditorViewModel(new FilterGroup(false,[new(FilterField.Views,FilterOperator.AtMost,FilterUnit.None,"3",""), new(FilterField.Duration,FilterOperator.AtLeast,FilterUnit.Minutes,"2","")]),d)),"filter",900,600);
 }
}
