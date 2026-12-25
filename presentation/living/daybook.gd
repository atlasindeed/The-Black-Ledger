extends "res://art/player.gd"

# Use the original player slice on the active life. The standalone checkout
# picker is unnecessary here because the client is inside its trusted repo.
signal order(action: String, target: String)
signal return_to_plate

func _ready():
 super._ready()
 repo.get_parent().hide()
 headline.get_parent().add_child(btn("Return to the scene",return_to_plate.emit))
 var controls=actions["work"].get_parent()
 actions["apply"]=btn("Apply for a regular job",func():order.emit("apply",str(focus_id)))
 actions["market"]=btn("Visit the market",func():order.emit("market",""))
 actions["wait4h"]=btn("Wait four hours",func():order.emit("wait4h",""))
 for action in ["apply","market","wait4h"]:controls.add_child(actions[action])
 redraw()

func invoke(action:String,target:String):
 order.emit(action,target)

func show_view(packet:Dictionary,message:String):
 view=packet
 feedback.text=message
 redraw()

func redraw():
 super.redraw()
 if not actions.has("apply"):return
 actions["apply"].disabled=view.is_empty() or actions["work"].disabled or view.get("ended",false)
 actions["market"].disabled=view.is_empty() or view.get("ended",false)
 actions["wait4h"].disabled=view.is_empty() or view.get("ended",false)
