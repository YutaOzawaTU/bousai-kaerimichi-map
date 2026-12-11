import json, urllib.request, os
wp=[(139.4646411,35.5662097),(139.4695,35.5615),(139.4467,35.5438),(139.4275,35.5315)]
coords=";".join(f"{lon},{lat}" for lon,lat in wp)
url=f"https://routing.openstreetmap.de/routed-foot/route/v1/driving/{coords}?overview=full&geometries=geojson"
req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"})
d=json.load(urllib.request.urlopen(req,timeout=60))
pts=d["routes"][0]["geometry"]["coordinates"]
route=[[round(lat,5),round(lon,5)] for lon,lat in pts]
print("route points",len(route),"km",round(d["routes"][0]["distance"]/1000,2))
route_js=",\n".join(f"  [{lat}, {lon}]" for lat,lon in route)
template=open(os.path.join(os.path.dirname(__file__),"App.template.tsx")).read()
code=template.replace("/*__ROUTE__*/",route_js)
out=os.path.expanduser("~/workspace/bousai-map/src/App.tsx")
open(out,"w").write(code)
print("wrote",out,len(code))
