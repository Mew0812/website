"""Compose captured application states and real playback events into a silent walkthrough."""
from session import capture,out,np,cv2
import tkinter as tk
import math

def render(root,steps):
    label=tk.Toplevel(root)
    label.overrideredirect(True)
    label.geometry('1920x112+0+0')
    caption=tk.Label(label,bg='#142f52',fg='white',font=('Yu Gothic UI',23,'bold'))
    caption.pack(fill='both',expand=True)
    movie=cv2.VideoWriter(str(out/'frames.avi'),cv2.VideoWriter_fourcc(*'MJPG'),24,(1920,1080))
    assert movie.isOpened()
    pointer=np.array([[0,0],[1,34],[10,26],[17,42],[25,38],[17,22],[31,22]],np.int32)
    x,y=200,80
    for shot,text,seconds,px,py in steps:
        caption.configure(text=text)
        root.update()
        if isinstance(shot,str):shot=cv2.imread(str(out/(shot+'.png')))
        base=np.full((1080,1920,3),(252,243,235),np.uint8)
        base[:112]=capture(label)
        base[146:1046,160:1760]=cv2.resize(shot,(1600,900),interpolation=cv2.INTER_CUBIC)
        frames=max(1,round(seconds*24))
        for i in range(frames):
            t=(1-math.cos(math.pi*min(1,(i+1)/min(frames,32))))/2
            point=(160+round((x+t*(px-x))*10/9),146+round((y+t*(py-y))*10/9))
            frame=base.copy()
            cv2.circle(frame,point,29,(244,155,62),3,cv2.LINE_AA)
            shape=pointer+point
            cv2.fillPoly(frame,[shape],(58,38,19),cv2.LINE_AA)
            cv2.polylines(frame,[shape],True,(255,255,255),2,cv2.LINE_AA)
            movie.write(frame)
        x,y=px,py
    movie.release()
