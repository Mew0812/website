using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.IO;
static class Snap {
 public static void Save(Window window,string key,int width=1280,int height=800){
  var el=(FrameworkElement)window.Content;
  var size=new Size(width,height);
  el.Measure(size); el.Arrange(new Rect(size)); el.UpdateLayout();
  var visual=new DrawingVisual();
  using(var dc=visual.RenderOpen()){
   dc.DrawRectangle(window.Background,null,new Rect(size));

  }
  var image=new RenderTargetBitmap(width*3/2,height*3/2,144,144,PixelFormats.Pbgra32);
  image.Render(visual);image.Render(el);
  var encoder=new PngBitmapEncoder(); encoder.Frames.Add(BitmapFrame.Create(image));
  using(var f=File.Create(key+".png"))encoder.Save(f);
 }
}
