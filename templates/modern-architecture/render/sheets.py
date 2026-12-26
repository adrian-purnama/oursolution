# python sheets.py <folder>: plan drawings on white paper, for the table picture, and the plans themselves
import sys
from PIL import Image
d=sys.argv[1]
for n in ['slope','yard','saw','roofs','back','barn','flat','slim']:
    i=Image.open(f'{d}/plan-{n}.png').convert('RGBA').resize((1500,1125),Image.LANCZOS)
    w=Image.new('RGBA',(1700,1275),'#f7f7f4'); w.alpha_composite(i,(100,75)); w.convert('RGB').save(f'{d}/sheet-{n}.png')
