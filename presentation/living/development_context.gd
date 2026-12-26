extends RefCounted
## Read-only descriptions of already observer-projected development records.
## No gameplay or authority decisions occur here.
static func lines(row:Dictionary)->PackedStringArray:
 var result=PackedStringArray()
 match row.get("stage",""):
  "quoted-empty":
   result.append("Quoted plot · not a shell")
   result.append("Current local municipal quote")
   result.append("%dd right · %dd works · %d timber" %[int(row.quote.price),int(row.quote.constructionCost),int(row.quote.materials)])
  "own-funded-works":
   result.append("Own works · not a shell")
   result.append("Funded commission · W%d"%int(row.progress.commissionedWeek))
   result.append("%d/%d worker-days paid" %[int(row.progress.workerDays),int(row.progress.workerDays)+int(row.progress.remainingDays)])
  "own-recorded-completion":
   result.append("Recorded completed shell")
   result.append("Own completion record · W%d"%int(row.completedWeek))
   result.append("Current tenancy not inferred")
 return result
