import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from session import capture, save, out, profile, cv2, np
sys.path.insert(0,sys.argv[1])
import tkinter as tk
from types import SimpleNamespace
from macro_studio import ui
from macro_studio.storage import Storage,default_data
from macro_studio.library import add_macro,add_folder
from macro_studio.editing import operation
from macro_studio.model import default_vision
from macro_studio.assets import save_image
from macro_studio.version import VERSION
assert VERSION==sys.argv[3]
ui.Hooks=lambda *_:SimpleNamespace(capturing=False,pressed=set())
root=tk.Tk()
root.withdraw()
root.after(360000,lambda:sys.exit('dialog timeout'))
data=default_data()
data['settings'].update(appearance='light',aim_auto=False,geometry='1440x810+0+0')
def op(kind,delay=300,**fields):
    return operation(dict(kind=kind,delay=delay,**fields))
def macro(folder,name,rows):
    m=add_macro(data,name,folder,rows)
    m['input_policy']={'mode':'single','allowed':[]}
    return m
folder=add_folder(data,'入力サポート')['id']
items=[('ブルーノート','24'),('ボールペン','50'),('クリアファイル','30'),('付箋','15'),('コピー用紙','10')]
rows=[]
for name,qty in items:
    for value,key,comment in [(name,9,'商品名'),(qty,9,'数量'),('入荷済み',13,'入荷状況')]:
        rows.extend([op('text',350,text=value,comment=comment),op('keys',350,keys=[key])])
rows[2]['text']='12'
main=macro(folder,'入荷リストにまとめて入力',rows)
macro(folder,'定型文を入力',[op('text',text='お問い合わせありがとうございます。')])
macro(folder,'見出しをコピー',[op('keys',keys=[17,67])])
buttons=[]
for title,color in [('登録',(215,120,42)),('確認',(124,161,21)),('保存',(201,98,130))]:
    pixels=np.full((56,164,3),color,np.uint8)
    cv2.putText(pixels,('ADD','OK','SAVE')[len(buttons)],(31,39),cv2.FONT_HERSHEY_DUPLEX,1,(255,255,255),2)
    buttons.append(save_image(data['images'],title+'ボタン',pixels))
folder=add_folder(data,'画面のチェック')['id']
vision=default_vision(buttons[0])
branch=op('if_start',0,vision=vision,present=True,comment='登録ボタンが見つかったら')
image=macro(folder,'ボタンを探して分岐',[branch,op('image_click',vision=vision,button='left',double=False),
    op('if_else',0,pair=branch['id']),op('wait',1000,comment='表示を待つ'),op('if_end',0,pair=branch['id'])])
macro(folder,'確認ボタンの表示を待つ',[op('image_appear',vision=default_vision(buttons[1]))])
from macro_studio.recording import Recording
rec=Recording(False,clock=lambda:0)
for i,kind in enumerate(['mouse_down','mouse_up']):
    rec.add(kind,(i+1)*100000000,x=640,y=320,button='left')
def recorded(name):
    return macro(folder,name,[operation(row) for row in rec.finish(set())])
mouse=recorded('クリックの記録')
for i,vk in enumerate([50,52]):
    for j,kind in enumerate(['key_down','key_up']):
        rec.add(kind,(4+i*3+j)*100000000,vk=vk,scan=vk-47,extended=False)
keys=recorded('数量の入力を記録')
app=ui.Studio(root,Storage(profile/'demo.json'),data)
for timer in (app.poll_timer,app.cursor_timer,app.conflict_timer,app.window_timer):root.after_cancel(timer)
root.report_callback_exception=lambda typ,exc,tb:sys.excepthook(typ,exc,tb)
root.deiconify()
root.update()
app.refresh(main['id'])
root.update()
for obj,key in [(mouse,'mouse'),(keys,'keys'),(main,'table')]:
    app.refresh(obj['id'])
    root.update()
    save(key,capture(root))
app.view_mode.set('blocks')
app.change_view()
root.update()
save('blocks',capture(root))


def dialog(name,show,change=None):
    bg=capture(root)
    def snap():
        d=next(w for w in root.winfo_children() if isinstance(w,tk.Toplevel) and w.winfo_viewable())
        try:
            if change:change(d)
            d.update_idletasks()
            panel=capture(d)
            h,w=panel.shape[:2]
            frame=(bg*0.69).astype(np.uint8)
            y,x=(810-h)//2,(1440-w)//2
            frame[y:y+h,x:x+w]=panel
            save(name,frame)
        finally:
            d.ok() if change else d.cancel()
    root.after(350,snap)
    show()
    root.update()
app.views.select((2,))
dialog('edit',lambda:app.edit_operation(True),lambda d:(d.values['text'].set('24'),d.delay.set('0.5')))
assert app.rows[2]['text']=='24' and app.rows[2]['delay']==500
save('edited',capture(root))
app.refresh(image['id'])
root.update()
save('branch',capture(root))
for mode in ('dark','light'):
    app.appearance.set(mode)
    app.refresh_appearance()
    root.update()
    if mode=='dark':save('monitor',capture(root))
dialog('condition',lambda:ui.ImageDialog(app,'if_start',branch))
dialog('recognition',lambda:ui.ImageDialog(app,'image_click',image['operations'][1]))
app.refresh(main['id'])
app.view_mode.set('table')
app.change_view()
save('ready',capture(root))
app.toggle_breakpoint(2)
root.update()
save('debug',capture(root))
dialog('shortcuts',lambda:app.configure('ショートカット'))


# Output is routed exclusively to these local cells. No WindowsInput, keyboard hook or clipboard.
from macro_studio.playback import Playback
from queue import Queue
from time import monotonic
from movie import render

class Sheet:
    def __init__(self):
        self.events=Queue()
    def key(self,vk,scan,extended,down):
        assert vk in (9,13)
        if down:self.events.put((monotonic(),vk))
    def unicode_character(self,value):
        self.events.put((monotonic(),value))

steps=[]
sheet=tk.Toplevel(root)
sheet.overrideredirect(True)
sheet.geometry('1440x810+0+0')
sheet.configure(bg='#f1f6fc')
tk.Label(sheet,text='入荷リスト      ｜      入荷管理デモ',font=('Yu Gothic UI',26,'bold'),bg='#f1f6fc',fg='#264263').pack(pady=36)
grid=tk.Frame(sheet,bg='#cadaec')
grid.pack()
cells=[]
for ri in range(6):
    for ci in range(3):
        cell=tk.Label(grid,width=18,height=2,text=['商品名','数量','入荷状況'][ci] if not ri else '',
                      font=('Yu Gothic UI',20),bg='#5748ab' if not ri else ('white' if ri%2 else '#eeeefd'),fg='white' if not ri else ('#147464' if ci==2 else '#213855'))
        cell.grid(row=ri,column=ci,padx=1,pady=1)
        if ri:cells.append(cell)
root.update()
target=Sheet()
finished=[]
player=Playback(target,finished.append)
start=monotonic()
player.start(app.rows,'once',1,1)
player.thread.join(20)
assert finished==[None],finished
index=0
last=capture(sheet)
while not target.events.empty():
    moment,key=target.events.get()
    if moment-start>0.03:steps.append((last,'再生すると、商品ごとに違う数量も自動で入力。',moment-start,0,0))
    start=moment
    if isinstance(key,int):
        cells[index].configure(bg='#e5f6f4')
        index+=1
    else:
        c=cells[index]
        c.configure(text=c.cget('text')+key,bg='#fff2cb')
    root.update()
    last=capture(sheet)
assert [c.cget('text') for c in cells]==[s for name,n in items for s in (name,n,'入荷済み')]
save('result',last)
hook=[(img,'繰り返しの入力作業を、自動化。',.13,0,0) for img,*_ in steps]
hook.append((last,hook[0][1],5-.13*len(steps),0,0))
scenes=[
    ('table','いつもの操作を記録。  ／  撮影用の模擬入力',3,309,30),
    ('mouse','クリックした位置とボタンを記録。  ／  模擬入力',3,645,172),
    ('keys','続けて「24」と入力。キーの順番も一覧に。  ／  模擬入力',4,672,262),
    ('table','入荷リストの数量を、12 から 24 に。',3,672,202),
    ('edit','入力する文字と待ち時間を調整。',4,706,380),
    ('edited','ブロック表示で、次の行へ進む手順も確認。',3,510,322),
    ('recognition','クリックしたいボタンを画像で指定。',3,605,298),
    ('condition','登録ボタンが画面にあるかを判定。',3,635,292),
    ('branch','見つかればクリック。なければ少し待機。',4,490,255),
    ('ready','入荷リストに戻って、まとめて再生。',2,429,29)]
render(root,sys.argv[4],hook+scenes+steps+[(last,'5 件の入力が完了しました。',13-sum(s[2] for s in steps),0,0),
    ('end','繰り返しの作業を、もっと簡単に。',5,0,0)])
root.destroy()
