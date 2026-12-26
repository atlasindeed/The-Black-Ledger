extends SceneTree
func _initialize():
 call_deferred("run")
func read_json(path):
 return JSON.parse_string(FileAccess.get_file_as_string("res://"+path+".json"))
func check(ok:bool,message:String):
 if not ok:
  push_error(message)
  quit(1)
  return false
 return true
func run():
 var ui=load("res://daybook.gd").new()
 root.add_child(ui)
 await process_frame
 var f=read_json("fixture")
 ui.show_view(read_json("outsider"),"Outside")
 if not check(not ui.payroll_text.text.contains(f.name),"Unentitled firm leaked"):return
 ui.show_view(read_json("owner"),"Owner")
 if not check(ui.payroll_text.text.contains(f.name),"Owner firm absent"):return
 if not check(ui.payroll_text.text.contains("Wages %dd"%int(f.paid)),"Actual wage total absent"):return
 ui.actions["payroll"].pressed.emit()
 if not check(ui.payroll_panel.visible,"Panel button fails"):return
 ui.show_view(read_json("worker"),"Worker")
 if not check(ui.payroll_text.text.contains(f.worker),"Own receipt absent"):return
 if not check(ui.payroll_text.text.contains("own receipt"),"Own entitlement absent"):return
 if not check(ui.payroll_text.text.contains("Personal wages · Week %d · %dd actual"%[int(f.week),int(f.own)]),"Cross-sector personal wage evidence absent"):return
 if not check(not ui.payroll_text.text.contains("Wages %dd"%int(f.paid)),"Owner totals leaked"):return
 print("PASS: actual owner, worker and unrelated projection displayed by real Daybook panel. Test-only preload textures; no full renderer claim.")
 quit(0)
