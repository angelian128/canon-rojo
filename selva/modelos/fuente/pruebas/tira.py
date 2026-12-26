from PIL import Image;import os,sys
S=os.environ['S'];sal=sys.argv[1];cols=int(sys.argv[2]);fs=sys.argv[3:];w,h=420,236
o=Image.new('RGB',(cols*w,-(-len(fs)//cols)*h))
for i,f in enumerate(fs): o.paste(Image.open(S+'/film_%s.png'%f).convert('RGB').resize((w,h)),(i%cols*w,i//cols*h))
o.save(S+'/'+sal);print(o.size)
