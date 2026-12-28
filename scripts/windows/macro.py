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
root.after(120000,lambda:sys.exit('dialog timeout'))
data=default_data()
data['settings'].update(appearance='light',aim_auto=False,geometry='1440x810+0+0')
def op(kind,delay=300,**fields):
    return operation(dict(kind=kind,delay=delay,**fields))
def macro(folder,name,rows):
    m=add_macro(data,name,folder,rows)
    m['input_policy']={'mode':'single','allowed':[]}
    return m
folder=add_folder(data,'入力サポート')['id']
loop=op('loop_start',0,count=3,comment='3 行分をまとめて入力')
rows=[loop,op('text',500,text='ブルーノート',comment='商品名'),op('keys',350,keys=[9],comment='次の列へ'),
      op('text',350,text='12',comment='数量'),op('keys',350,keys=[9]),op('text',350,text='入荷済み',comment='ステータス'),
      op('keys',350,keys=[13],comment='次の行へ'),op('loop_end',0,pair=loop['id'])]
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
app=ui.Studio(root,Storage(profile/'demo.json'),data)
for timer in (app.poll_timer,app.cursor_timer,app.conflict_timer,app.window_timer):root.after_cancel(timer)
root.report_callback_exception=lambda typ,exc,tb:sys.excepthook(typ,exc,tb)
root.deiconify()
root.update()
app.refresh(main['id'])
root.update()
save('table',capture(root))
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
app.views.select((3,))
dialog('edit',lambda:app.edit_operation(True),lambda d:d.values['text'].set('24'))
assert app.rows[3]['text']=='24'
app.refresh(image['id'])
root.update()
save('branch',capture(root))
dialog('condition',lambda:ui.ImageDialog(app,'if_start',branch))
dialog('recognition',lambda:ui.ImageDialog(app,'image_click',image['operations'][1]))
app.refresh(main['id'])
app.view_mode.set('table')
app.change_view()
app.toggle_breakpoint(3)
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

steps=[
    ('table','01    Macro Studio     /     フォルダから「入荷リストにまとめて入力」を選択',4,130,194),
    ('table','商品名・数量・入荷状況を入力し、次の行へ進む手順です',3,817,322),
    ('blocks','02    ブロック表示で、繰り返す範囲を確認',4,426,220),
    ('edit','数量を 12 から 24 に変更して保存',4,681,364),
    ('branch','03    画面に合わせて処理を変える、別のマクロも見てみましょう',3,112,381),
    ('condition','登録ボタンが見つかったときだけ処理を進めます',4,566,335),
    ('recognition','画像の一致率や、見つからないときの動作を設定',4,728,449),
    ('debug','04    入荷リストに戻り、数量の行にブレークポイントを設定',3,323,376),
    ('debug','通常再生で、編集した手順を模擬の表に 3 回入力します',3,433,28),
]
sheet=tk.Toplevel(root)
sheet.overrideredirect(True)
sheet.geometry('1440x810+0+0')
sheet.configure(bg='#f1f6fc')
tk.Label(sheet,text='入荷リスト    /    撮影用の模擬画面',font=('Yu Gothic UI',26,'bold'),bg='#f1f6fc',fg='#264263').pack(pady=70)
grid=tk.Frame(sheet,bg='#cadaec')
grid.pack()
cells=[]
for ri in range(4):
    for ci in range(3):
        cell=tk.Label(grid,width=20,height=3,text=['商品名','数量','入荷状況'][ci] if not ri else '',
                      font=('Yu Gothic UI',20),bg='#285897' if not ri else 'white',fg='white' if not ri else '#213855')
        cell.grid(row=ri,column=ci,padx=1,pady=1)
        if ri:cells.append(cell)
root.update()
target=Sheet()
finished=[]
player=Playback(target,finished.append)
start=monotonic()
player.start(app.rows,'once',1,0.8)
player.thread.join(20)
assert finished==[None],finished
index=0
last=capture(sheet)
while not target.events.empty():
    moment,key=target.events.get()
    steps.append((last,'05    自動入力中     /     実際の再生エンジンから模擬画面への入力',moment-start,1210,130))
    start=moment
    if isinstance(key,int):
        cells[index].configure(bg='#e0f4ee')
        index+=1
    else:
        c=cells[index]
        c.configure(text=c.cget('text')+key,bg='#fff2cb')
    root.update()
    last=capture(sheet)
assert [c.cget('text') for c in cells]==['ブルーノート','24','入荷済み']*3
steps.append((last,'3 行の入力が完了しました',3,741,463))
steps.append(('shortcuts','06    よく使う操作にはショートカットを設定できます',3,676,302))
render(root,steps)
root.destroy()
