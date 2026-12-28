"""Silent 30 fps camera moves over isolated window captures."""
from session import capture,out,np,cv2
import tkinter as tk
import math

def render(root,title,steps):
    label=tk.Toplevel(root)
    label.overrideredirect(True)
    label.geometry('1920x140+0+0')
    caption=tk.Label(label,bg='#30275e',fg='white',font=('Yu Gothic UI',32,'bold'))
    caption.pack(fill='both',expand=True)
    movie=cv2.VideoWriter(str(out/'frames.avi'),cv2.VideoWriter_fourcc(*'MJPG'),30,(1920,1080))
    assert movie.isOpened()
    pointer=np.array([[0,0],[1,42],[12,32],[21,52],[32,47],[22,27],[40,27]],np.int32)
    previous=None
    for shot,text,seconds,px,py in steps:
        closing=isinstance(shot,str) and shot=='end'
        caption.configure(text=text)
        root.update()
        strip=capture(label)
        if closing:
            label.geometry('1920x940+0+0')
            caption.configure(text=title,bg='#ebe6ff',fg='#42347b',font=('Segoe UI',94,'bold'))
            root.update()
            shot=capture(label)
        elif isinstance(shot,str):
            shot=cv2.imread(str(out/(shot+'.png')))
        frames=max(1,round(seconds*30))
        for i in range(frames):
            t=(1-math.cos(math.pi*min(1,(i+1)/24)))/2
            if px:
                scale=1.34+0.82*t
                left=min(0,max(1920-1440*scale,960-px*scale))
                top=min(0,max(940-810*scale,470-py*scale))
                view=cv2.warpAffine(shot,np.float32([[scale,0,left],[0,scale,top]]),(1920,940))
                point=(round(px*scale+left+145*(1-t)),round(py*scale+top+85*(1-t)))
                if 24<=i<40:cv2.circle(view,point,10+(i-24)*3,(247,138,115),4,cv2.LINE_AA)
                shape=pointer+point
                cv2.fillPoly(view,[shape],(80,42,35),cv2.LINE_AA)
                cv2.polylines(view,[shape],True,(255,255,255),3,cv2.LINE_AA)
            elif closing:view=shot
            else:view=cv2.resize(shot[:705],(1920,940))
            frame=np.vstack([view,strip])
            if previous is not None and i<10 and frames>25:
                frame=cv2.addWeighted(previous,1-i/10,frame,i/10,0)
            if closing and frames-i<=30:frame=cv2.convertScaleAbs(frame,alpha=(frames-i-1)/30)
            movie.write(frame)
        previous=frame
    movie.release()
