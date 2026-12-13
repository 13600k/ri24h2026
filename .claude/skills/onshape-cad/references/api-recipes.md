# Budgeted API recipes (`onshape-api` → `onshape_api_call`)

Every recipe below costs **real calls** from the 2,500/yr allocation. Say the cost before calling. `onshape_api_search`, `onshape_api_explain`, `onshape_api_schema`, `onshape_list_resources`, `onshape_read_resource` and `onshape_error_lookup` are free: use them to check a body before spending a call. All operation IDs were confirmed with `onshape_api_search` on 2026-12-11.

Path parameters are named: `{"did", "wvm": "w"|"v"|"m", "wvmid", "eid"}`. Some endpoints use `wid` and accept only a workspace.

The status column means:
- **verified**: run here
- **guide**: from Onshape's API guide, not yet run here. After the first successful use, change it to verified and record any corrections.

| # | Recipe | operationId | Cost | Status |
|---|---|---|---|---|
| 1 | Feature list, params and namespaces | `getPartStudioFeatures` | 1 | verified |
| 2 | Runtime error text, or any measurement/count, in a Part Studio | `evalFeatureScript` | 1 | verified |
| 3 | Assembly instances and their IDs | `getAssemblyDefinition` | 1 | guide |
| 4 | Insert a Part Studio, part or assembly | `createInstance` | 1 | guide |
| 5 | Assembly mate connector | `addFeature` (`BTMMateConnector-66`) | 1 | guide |
| 6 | Fastened mate | `addFeature` (`BTMMate-64`) | 1 | guide |
| 7 | Configuration definition and parameter IDs | `getConfiguration` | 1 | guide |
| 8 | Encode a configuration string | `encodeConfigurationMap` | 1 | guide |
| 9 | Render a view | `onshape_screenshot` tool | 1 | verified |
| 10 | Who am I, and validate the keys | `sessionInfo` | 1 | verified |
| 11 | Read or write Feature Studio text (push fallback) | `getFeatureStudioContents` / `updateFeatureStudioContents` | 1 each | guide |
| 12 | Which parts each custom feature made or touched (robot studies) | `evalFeatureScript` | 1 per Part Studio | guide |

## 1. `getPartStudioFeatures`

```json
{"endpoint": "getPartStudioFeatures",
 "path_params": {"did": "<did>", "wvm": "w", "wvmid": "<wid>", "eid": "<partStudioEid>"},
 "query_params": {"includeGeometryIds": "false"}}
```

- `features[]` gives `featureId`, `featureType` (the exported symbol), `name`, `namespace` (`d<did>::v<vid>::e<eid>::m<mv>` for a library feature) and `parameters[]` (`parameterId`, btType, value or expression).
- `featureStates` gives the OK or ERROR status, but no message text; use recipe 2 for that.
- It returns a premade feature's full parameter list. The free route is the Part Studio's Show code (`scripts/onshape_show_code.mjs`), which gives the same values already written as FeatureScript; see [premade features](premade-features.md).

## 2. Runtime error text: `evalFeatureScript`

```json
{"endpoint": "evalFeatureScript",
 "path_params": {"did": "<did>", "wvm": "w", "wvmid": "<wid>", "eid": "<partStudioEid>"},
 "body": {"script": "function(context is Context, queries is map) { return getFeatureStatus(context, makeId(\"<featureId>\")); }"}}
```

- The call returns `result` with `statusType`, `statusEnum`, `statusMsg` and `faultyParameters`, plus a `notices[]` array that includes **compile errors of imported Feature Studios**.
- Normally `onshape_push.mjs` shows all of this for free. Use this recipe only when the browser can't.
- Verified 2026-12-11 for counting and measuring, e.g. `size(evaluateQuery(context, qBodyType(qEverything(EntityType.BODY), BodyType.MATE_CONNECTOR)))`, or each connector's origin via `evMateConnector(context, {"mateConnector" : mc}).origin`. Lengths come back as numbers in meters unless divided by a unit (`/ inch`). Mate connectors that a custom feature creates **don't get feature-list rows**, so count them this way.
- The same endpoint can return deterministic IDs. For example, `transientQueriesToStrings(evaluateQuery(context, qBodyType(qEverything(EntityType.BODY), BodyType.MATE_CONNECTOR)))` gives the Part Studio's mate connectors.

### 2a. Feature → part map for a robot study (recipe 12)

Use it only for a Part Studio whose custom features the names can't tie to parts (the study's caveat "custom feature not tied to parts"), at most **5 calls per study** (the user's rule, 2026-12-11). The feature ids are the `fid`s in that studio's `code[].usage.features` in study.json. `wvm` is `v` for a linked document at its version.

```json
{"endpoint": "evalFeatureScript",
 "path_params": {"did": "<did>", "wvm": "v", "wvmid": "<vid>", "eid": "<partStudioEid>"},
 "body": {"script": "function(context is Context, queries is map) { var out = {}; for (var fid in [\"<fid1>\", \"<fid2>\"]) { var names = []; for (var b in evaluateQuery(context, qBodyType(qOwnerBody(qCreatedBy(makeId(fid))), BodyType.SOLID))) { names = append(names, getProperty(context, { \"entity\" : b, \"propertyType\" : PropertyType.NAME })); } out[fid] = names; } return out; }"}}
```

`qCreatedBy` returns the bodies a feature made and, through `qOwnerBody`, the bodies whose faces or edges it made (a lightening or hole feature).

To record the result:
1. Save the response as a file and run `node scripts/kb_featuremap.mjs <key> --apply "<studio>" <file>`. It accepts the typed `BTFSValueMap` reply as it comes, or a plain fid → names map.
2. Re-derive with `kb_reclassify.mjs`, then re-ingest.

How to spend fewer calls:
- `node scripts/kb_featuremap.mjs <key>` lists the candidates with their requests and cost.
- Pick studios that cover different unknown Feature Studios: a library tied in one studio counts as known in all of them. For 3005, two calls (4A and 3A, 2026-12-12) settled eight studios.
- Trim the fid list to the untied features: the reply stays short and the cost is the same.

## 3. `getAssemblyDefinition`

```json
{"endpoint": "getAssemblyDefinition",
 "path_params": {"did": "<did>", "wvm": "w", "wvmid": "<wid>", "eid": "<assemblyEid>"}}
```

`rootAssembly.instances[]` gives each instance's `id`, used in occurrence paths, plus `documentId`, `elementId`, `partId` and `configuration`.

## 4. `createInstance`: insert into an assembly

```json
{"endpoint": "createInstance",
 "path_params": {"did": "<did>", "wid": "<wid>", "eid": "<assemblyEid>"},
 "body": {"documentId": "<sourceDid>", "elementId": "<sourcePartStudioEid>",
          "versionId": "<sourceVid, for another document>",
          "isWholePartStudio": true,
          "configuration": "<encoded string from recipe 8, or omit for default>"}}
```

- For one part, use `"partId": "<partId>"` with `"includePartTypes": ["PARTS"]` instead of `isWholePartStudio`.
- For an assembly, use `"isAssembly": true`.
- The instance lands at the identity transform. For master-skeleton Part Studios, that is already the right place.

## 5. Assembly mate connector: `addFeature`

```json
{"endpoint": "addFeature",
 "path_params": {"did": "<did>", "wvm": "w", "wvmid": "<wid>", "eid": "<assemblyEid>"},
 "body": {"feature": {
   "btType": "BTMMateConnector-66", "featureType": "mateConnector", "name": "MC frame",
   "suppressed": false, "parameters": [
     {"btType": "BTMParameterEnum-145", "enumName": "Origin type", "value": "ON_ENTITY", "parameterId": "originType"},
     {"btType": "BTMParameterQueryWithOccurrenceList-67", "parameterId": "originQuery", "queries": [
       {"btType": "BTMInferenceQueryWithOccurrence-1083", "inferenceType": "CENTROID",
        "path": ["<instanceId>"], "deterministicIds": ["<face/edge/vertex id>"]}]}]}}}
```

- `path` lists the instance IDs from the top level down (recipe 3).
- `deterministicIds` come from `getBodyDetails` or from recipe 2.
- The response's `feature.featureId` is what recipe 6 needs.

## 6. Fastened mate: `addFeature`

```json
{"endpoint": "addFeature",
 "path_params": {"did": "<did>", "wvm": "w", "wvmid": "<wid>", "eid": "<assemblyEid>"},
 "body": {"feature": {
   "btType": "BTMMate-64", "featureType": "mate", "name": "Fasten frame-motor", "version": 2,
   "suppressed": false, "namespace": "", "returnAfterSubfeatures": false, "subFeatures": [],
   "parameters": [
     {"btType": "BTMParameterEnum-145", "enumName": "Mate type", "value": "FASTENED", "parameterId": "mateType"},
     {"btType": "BTMParameterQueryWithOccurrenceList-67", "parameterId": "mateConnectorsQuery", "queries": [
       {"btType": "BTMFeatureQueryWithOccurrence-157", "path": [], "featureId": "<mateConnectorFeatureId A>", "queryData": ""},
       {"btType": "BTMFeatureQueryWithOccurrence-157", "path": [], "featureId": "<mateConnectorFeatureId B>", "queryData": ""}]}]}}}
```

- Other `value`s: SLIDER, CYLINDRICAL, REVOLUTE, PIN_SLOT, PLANAR, BALL, PARALLEL.
- The guide only shows mates between **assembly** mate connectors. Referencing a Part Studio `opMateConnector` directly isn't documented. Try `BTMIndividualQueryWithOccurrence-811` with `path: [instanceId]` and the connector's deterministic ID from recipe 2, check it with `onshape_api_schema` first, and record the result here.
- **Total for one fasten:** 1 (definition) + 2 (connectors) + 1 (mate) = **4**, or 2 if the connectors already exist.

## 7 and 8. Configurations

- `getConfiguration`, with path `{did, wvm, wvmid, eid}`, gives `configurationParameters[]` with `parameterId`, type and allowed values. The free way is reading the Part Studio's Configuration panel in the browser.
- `encodeConfigurationMap`, with path `{did, eid}`, query `versionId` and body `{"parameters": [{"parameterId": "<id>", "parameterValue": "<value>"}]}`, returns `queryParam`, e.g. `configuration=List_x%3DFoo`. Pass that string as `createInstance.configuration`.
- FeatureScript `addInstance` takes a plain map, `{"<paramId>": value}`, and needs neither call.

## 9. `onshape_screenshot` (tool, not `onshape_api_call`)

`{"did", "wvm": "w", "wvmid", "eid", "view": {"type": "preset", "name": "isometric"|"front"|"top"|...}, "output_path": "<abs path>.png"}`. It costs 1 call per view and is always auto-fit.

## 11. Feature Studio text: push fallback

- `updateFeatureStudioContents`, with path `{did, wvm: "w", wvmid, eid}` and body `{"contents": "<full text>"}`, costs 1.
- The API can't report compile errors. Follow with recipe 2 on a Part Studio that imports the studio, for 1 more call, or look in the browser.
- The FS MCP's `put_featurescript` (~3) and `test_featurescript` (~4) cost more than this for the same job.
