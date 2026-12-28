"""Only render this process's Tk widgets on an inactive, private desktop."""
import ctypes as c, os, sys, tempfile, uuid
from pathlib import Path

out = Path(sys.argv[2]).resolve()
out.mkdir(parents=True,exist_ok=True)
profile = Path(tempfile.mkdtemp(dir=out))
for key in ('APPDATA','LOCALAPPDATA','USERPROFILE','HOME','TEMP','TMP'):
    os.environ[key] = str(profile)
os.chdir(profile)
u,g = c.windll.user32,c.windll.gdi32
u.CreateDesktopW.restype = c.c_void_p
desktop=u.CreateDesktopW('Studio'+uuid.uuid4().hex,None,None,0,0x1ff,None)
if not desktop or not u.SetThreadDesktop(c.c_void_p(desktop)):
    raise RuntimeError('専用デスクトップを作成できません')
u.SetProcessDPIAware()
import cv2, numpy as np
for fn in [g.CreateCompatibleDC,g.CreateCompatibleBitmap,g.SelectObject,u.GetDC]:
    fn.restype=c.c_void_p

def capture(widget):
    widget.update_idletasks()
    w,h=widget.winfo_width(),widget.winfo_height()
    hwnd=c.c_void_p(widget.winfo_id())
    pid=c.c_ulong()
    u.GetWindowThreadProcessId(hwnd,c.byref(pid))
    if pid.value!=os.getpid() or w<2 or h<2: raise RuntimeError('撮影対象外')
    ptr=c.c_void_p
    dc=ptr(u.GetDC(hwnd))
    mem=ptr(g.CreateCompatibleDC(dc))
    bitmap=ptr(g.CreateCompatibleBitmap(dc,w,h))
    old=ptr(g.SelectObject(mem,bitmap))
    try:
        if not u.PrintWindow(hwnd,mem,3): raise RuntimeError('PrintWindow failed')
        frame=np.empty((h,w,4),np.uint8)
        if g.GetBitmapBits(bitmap,frame.nbytes,ptr(frame.ctypes.data))!=frame.nbytes: raise RuntimeError('frame error')
        return frame[:,:,:3].copy()
    finally:
        g.SelectObject(mem,old)
        g.DeleteObject(bitmap)
        g.DeleteDC(mem)
        u.ReleaseDC(hwnd,dc)

def save(name,frame):
    assert frame.std()>5,name
    cv2.imwrite(str(out/(name+'.png')),frame)
    cv2.imwrite(str(out/(name+'-small.jpg')),cv2.resize(frame,(640,360)))
    print(name,frame.shape,flush=True)
