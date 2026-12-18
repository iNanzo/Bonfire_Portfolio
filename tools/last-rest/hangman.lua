-- Verify Blender's transparent poses, ink the silhouette on a separate
-- layer, then save the editable Aseprite source for the game atlas.
local p = app.params
local tags = {{"Idle",1,4,.18},{"Walk",5,12,.10},{"Wind",13,16,.16},{"Strike",17,20,.065}}
local doc = Sprite(400,400,ColorMode.RGB)
local ink = doc.layers[1]
ink.name = "Silhouette"
local art = doc:newLayer()
art.name = "Hangman"
local light = doc:newLayer()
light.name = "Ember Bounce"
light.blendMode = BlendMode.SCREEN
local pc = app.pixelColor
local outline = pc.rgba(11,9,22,235)
local frames = {}
for i=1,20 do
  if i>1 then doc:newEmptyFrame() end
  local frame = doc.frames[i]
  local im = Image{fromFile=p.dir.."/pose"..(i-1)..".png"}
  assert(im.width == 400 and im.height == 400)
  local rect = im:shrinkBounds()
  assert(rect.width > 140 and rect.height > 155, "Missing geometry at "..i)
  assert(rect.x>1 and rect.y>1 and rect.x+rect.width<399 and rect.y+rect.height<399,
         "Cropped pose "..i)
  local mask = Image(400,400)
  local bounce = Image(400,400)
  local bright = 0
  for px in im:pixels(rect) do
    local c = px()
    if pc.rgbaA(c)>127 then
      if pc.rgbaR(c)>238 and pc.rgbaG(c)>128 and pc.rgbaB(c)<160 then
        bright = bright+1
        for y=-8,8 do
          for x=-8,8 do
            local u,v=px.x+x,px.y+y
            if pc.rgbaA(im:getPixel(u,v))>127 then
              local amount=math.floor(160 - math.sqrt(x*x+y*y)*19)
              if amount > pc.rgbaA(bounce:getPixel(u,v)) then
                bounce:drawPixel(u,v,pc.rgba(255,81,0,amount))
              end
            end
          end
        end
      end
      local x,y=px.x,px.y
      mask:drawPixel(x+1,y,outline)
      mask:drawPixel(x-1,y,outline)
      mask:drawPixel(x,y+1,outline)
      mask:drawPixel(x,y-1,outline)
    end
  end
  assert(bright > 38, "No glowing rope on "..i)
  for j,other in ipairs(frames) do
    assert(not im:isEqual(other),"Duplicate pose "..i.." and "..j)
  end
  frames[i] = im
  doc:newCel(art,frame,im)
  doc:newCel(ink,frame,mask)
  doc:newCel(light,frame,bounce)
end
for _,t in ipairs(tags) do
  local tag=doc:newTag(t[2],t[3])
  tag.name=t[1]
  for i=t[2],t[3] do doc.frames[i].duration=t[4] end
end
assert(#doc.tags==4 and #doc.frames==20)
doc:saveAs(p.src)
-- Composite the warm light while alpha blending is still available.
doc:flatten()
doc:saveAs(p.dir.."/flat.aseprite")
print("Saved atlas source: "..p.src)
