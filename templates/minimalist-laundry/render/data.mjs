import {readFileSync,writeFileSync} from 'node:fs'
const all=JSON.parse(readFileSync('C:/Users/adria/AppData/Local/Temp/claude/s/006077568156/scratchpad/kit/tables.json','utf8'))['minimalist-laundry']
const R=(title,price,unit,category,turnaround,note,home=false,details)=>({title,price,unit,category,turnaround,note,...(details?{details}:{}),home})
const rows=[
R('Wash and fold','$4.50','per kilo','by_weight','Next day','Washed, dried and folded'),
R('Wash, iron and fold','$6.50','per kilo','by_weight','2 days','The same, with every piece ironed'),
R('Same-day wash','$8.00','per kilo','by_weight','Same day','Hand it in before 9 am, back by 7 pm'),
R('Shirt','$3.50','per piece','clothes','Next day','Washed, ironed, folded or on a hanger',true),
R('Trousers','$5.00','per piece','clothes','Next day','Pressed with or without a crease',true),
R('Knitwear','$6.00','per piece','clothes','2 days','Washed cool, dried flat'),
R('Dress','$9.00','per piece','clothes','2 days','Plain cotton, linen or polyester'),
R('Suit, two pieces','$16.00','per suit','clothes','3 days','Dry cleaned and pressed',true),
R('Winter coat','$18.00','per piece','clothes','4 days','Wool, padded or down'),
R('Bed set','$14.00','per set','household','Next day','Duvet cover, sheet and two pillowcases',true),
R('Duvet, single','$18.00','per piece','household','2 days','Synthetic or down'),
R('Duvet, double','$24.00','per piece','household','2 days','Synthetic or down',true),
R('Curtains','$6.00','per square metre','household','4 days','Hooks off, please. We measure them here'),
R('Silk or cashmere','$8.00','per piece','care','3 days','Washed by hand, one at a time',false,'We test a hidden seam first. If the colour runs, we stop and call you before we go on.'),
R('Wedding dress','from $90.00','per dress','care','2 weeks','Looked at together before we start',true,'Bring it in, do not send it with a driver. We look at the fabric and every mark with you, and write down the price before you leave.'),
R('Stain treatment','Free','','care','No extra time','Included. Tell us what it was, and when',false,'Coffee, wine and grass usually come out within two days. Old oil and ink often do not, and we say so before we start.'),
R('Button sewn on','$1.00','per button','care','Next day','We match it from our button box'),
]
rows.forEach((r,i)=>r.sort=(i+1)*10)
writeFileSync('../data/price-list.json',JSON.stringify({table:all.find(t=>t.slug==='price-list'),rows},null,1))
writeFileSync('../data/inquiries.json',JSON.stringify({table:all.find(t=>t.slug==='inquiries'),rows:[]},null,1))
