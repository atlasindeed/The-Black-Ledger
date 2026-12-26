extends RefCounted
## Geometry audit against the genuine instantiated source scene. Scrollable
## content may extend beneath its own clipping viewport; the viewport itself
## and every other visible top-level control must remain within the window.
static func violations(node:Node,bounds:Rect2,in_scroll:bool=false)->Array:
 var failures:Array=[]
 if node is Control and node.is_visible_in_tree() and not in_scroll:
  var r=node.get_global_rect()
  if r.size.x>0 and r.size.y>0 and (r.position.x<bounds.position.x-2 or r.position.y<bounds.position.y-2 or r.end.x>bounds.end.x+2 or r.end.y>bounds.end.y+2):
   failures.append(str(node.get_class())+" "+str(node.name)+" "+str(r))
 var next=in_scroll or node is ScrollContainer
 for child in node.get_children():failures.append_array(violations(child,bounds,next))
 return failures
