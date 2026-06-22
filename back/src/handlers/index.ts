// Side-effect barrel: importing every handler module runs its @Route decorator,
// populating the route registry consumed by app.Handlers.pipeline()/routes().
import './chat/index.ts'
import './customer/index.ts'
import './opportunity/index.ts'
import './property/index.ts'
