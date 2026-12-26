import sys,json,urllib.request,urllib.parse,time,os
UA={"User-Agent":"template-picture-search/1.0"}
def api(**k):
    k.update(action="query",format="json",prop="imageinfo",iiprop="url|size|extmetadata",iiextmetadatafilter="LicenseShortName|Artist",iiurlwidth=1280)
    r=urllib.request.Request("https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(k),headers=UA)
    return json.load(urllib.request.urlopen(r,timeout=25)).get("query",{}).get("pages",{}).values()
if sys.argv[1]=="s":
    for q in sys.argv[2:]:
        print("##",q)
        try:
            for x in sorted(api(generator="search",gsrnamespace=6,gsrlimit=15,gsrsearch=q+" haslicense:unrestricted filetype:bitmap"),key=lambda x:x["index"]):
                i=x["imageinfo"][0]
                if i["width"]>=900: print("  ",i["extmetadata"].get("LicenseShortName",{}).get("value"),f'{i["width"]}x{i["height"]}',x["title"][5:])
        except Exception as e: print("ERR",e); 
        time.sleep(6)
else:
    d=sys.argv[2]
    for t in sys.argv[3:]:
        try:
            x=list(api(titles="File:"+t))[0]; i=x["imageinfo"][0]
            print(t,i["extmetadata"].get("LicenseShortName",{}).get("value"),i["width"],i["descriptionurl"])
            time.sleep(5)
            u=i["url"] if d=="full" and i["size"]<9e6 else i.get("thumburl",i["url"])
            b=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read()
            open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"raw",t.replace(" ","_")),"wb").write(b)
        except Exception as e: print("ERR",t,e)
        time.sleep(6)
