-- Assemble Blender passes, ink the silhouette, tag all facings and keep editable layers.
local path = app.fs.joinPath
local root = app.fs.currentPath
local scratch = path(root, ".scratch", "elias")
if app.params.palette then
  -- The indexer averages coverage with adjacent shades. Keep solid faces opaque.
  local palette = app.activeSprite.palettes[1]
  for i=0,#palette-1 do
    local color = palette:getColor(i)
    if color.alpha > 240 then
      color.alpha = 255
      palette:setColor(i, color)
    end
  end
  return
end

local facings = {"E", "SE", "S", "SW", "W", "NW", "N", "NE"}
local actions = {
  {"Aim", 2, .38}, {"Stride", 6, .077}, {"Recoil", 2, .06},
  {"Guard", 1, .38}, {"Advance", 6, .077}, {"Slash", 3, .06}
}
local pc = app.pixelColor
local function pass(sprite, back, front, i, filename)
  local base = Image{fromFile=path(scratch, filename)}
  assert(base and base.width == sprite.width and base.height == sprite.height)
  local ink = Image(base.spec)
  local function alpha(x, y)
    return pc.rgbaA(base:getPixel(x, y))
  end
  local function mark(x,y,a)
    if x >= 0 and y >= 0 and x < base.width and y < base.height and alpha(x,y)<230 then
      if a > pc.rgbaA(ink:getPixel(x,y)) then
        ink:drawPixel(x,y,pc.rgba(12,10,19,a))
      end
    end
  end
  for k in base:pixels(base:shrinkBounds()) do
    local a = pc.rgbaA(k())
    if a>64 then
      local x,y,edge = k.x,k.y,math.floor(a*.82)
      mark(x-1,y,edge)
      mark(x+1,y,edge)
      mark(x,y-1,edge)
      mark(x,y+1,edge)
    end
  end
  sprite:newCel(back, i, ink)
  sprite:newCel(front, i, base)
end

local function document(size)
  local sprite = Sprite(size, size, ColorMode.RGB)
  local back, front = sprite.layers[1], sprite:newLayer()
  back.name = "Ink"
  front.name = "Elias"
  return sprite, back, front
end
local s, back, front = document(224)
-- Aseprite extends tags when a frame is appended at their end.
for i=2,160 do s:newEmptyFrame() end
local i = 1
for _, facing in ipairs(facings) do
  for _, action in ipairs(actions) do
    local start = i
    for frame=1,action[2] do
      pass(s, back, front, i, string.format("elias%03d.png", i-1))
      s.frames[i].duration = action[3]
      i = i+1
    end
    local tag = s:newTag(start, i-1)
    tag.name = facing .. " " .. action[1]
  end
end
assert(#s.frames == 160 and #s.tags == 48)
s:saveAs(path(scratch, "elias.aseprite"))
s:flatten()
s:saveAs(path(scratch, "flat.aseprite"))
local bust, b, f = document(256)
pass(bust, b, f, 1, "portrait.png")
bust:saveAs(path(scratch, "elias-portrait.aseprite"))
bust:saveCopyAs(path(scratch, "elias-portrait.png"))
print("Elias Bell: rendered 160 frames, 48 tags and one portrait.")
