# congraphdb Restructure Task

## 1. Root Cleanup
- [x] Create `scratch/` directory
- [x] Move debug JS files to `scratch/`
- [x] Move debug Rust files to `scratch/`
- [x] Move temp data files ([.cgraph](file:///C:/Git/ML-Graph/congraphdb/test-temp.cgraph), [.wal](file:///C:/Git/ML-Graph/congraphdb/test_wal.wal)) to `scratch/`
- [ ] Add `scratch/` to [.gitignore](file:///C:/Git/ML-Graph/congraphdb/.gitignore)

## 2. Decompose [src/query/processor/operator.rs](file:///C:/Git/ML-Graph/congraphdb/src/query/processor/operator.rs) (147KB)
- [ ] Create `src/query/processor/operator/` directory
- [ ] Extract [types.rs](file:///C:/Git/ML-Graph/congraphdb/src/core/types.rs) (Row, Value, NodeValue, RelValue, PathValue, From impls)
- [ ] Extract `traits.rs` (PhysicalOperator trait)
- [ ] Extract `util.rs` (ConstOperator, shared eval_binary_op, is_truthy)
- [ ] Extract `eval.rs` (shared evaluate_expression free fn)
- [ ] Extract `scan.rs` (NodeScanOperator)
- [ ] Extract `filter.rs` (FilterOperator)
- [ ] Extract `projection.rs` (ProjectionOperator)
- [ ] Extract `mutate.rs` (SetOperator, DeleteOperator, RemoveOperator, MergeOperator)
- [ ] Extract `pattern.rs` (PatternMatchOperator, OptionalMatchOperator)
- [ ] Extract `aggregate.rs` (AggregateOperator, AggregateCall, AggregateState)
- [ ] Extract `sort.rs` (SortOperator, DistinctOperator, LimitOperator)
- [ ] Write `operator/mod.rs` with re-exports
- [ ] Compile check

## 3. Decompose [src/query/parser/cypher.rs](file:///C:/Git/ML-Graph/congraphdb/src/query/parser/cypher.rs) (63KB)
- [ ] Create `src/query/parser/` sub-files
- [ ] Extract `ast.rs` (all AST types)
- [ ] Extract `util.rs` (parse_identifier, parse_label, parse_properties, parse_literal)
- [ ] Extract `expr.rs` (parse_expr and sub-parsers)
- [ ] Extract `pattern.rs` (parse_pattern, parse_node_pattern, parse_rel_pattern)
- [ ] Extract [ddl.rs](file:///C:/Git/ML-Graph/congraphdb/test_sql_ddl.rs) (CREATE NODE TABLE, CREATE REL TABLE, DROP INDEX parsers)
- [ ] Extract `dml.rs` (CREATE, SET, DELETE, REMOVE, MERGE parsers)
- [ ] Extract `query.rs` (parse_query, MATCH, RETURN, WHERE, WITH parsers)
- [ ] Rewrite [cypher.rs](file:///C:/Git/ML-Graph/congraphdb/src/query/parser/cypher.rs) → thin [mod.rs](file:///C:/Git/ML-Graph/congraphdb/src/core/mod.rs) with parse_cypher() entry + re-exports
- [ ] Compile check

## 4. Decompose [src/query/processor/executor.rs](file:///C:/Git/ML-Graph/congraphdb/src/query/processor/executor.rs) (51KB)
- [ ] Create `src/query/processor/executor/` directory
- [ ] Extract `result.rs` (QueryResult, QueryStatistics)
- [ ] Extract `convert.rs` (convert_value, convert_to_core_value, literal_to_value helpers)
- [ ] Extract `builder.rs` (build_pattern_operator, build_optional_match_operator)
- [ ] Extract `select.rs` (execute_select, determine_query_type)
- [ ] Extract `create.rs` (execute_create_pattern, create_pattern, get_or_create_* helpers)
- [ ] Extract [ddl.rs](file:///C:/Git/ML-Graph/congraphdb/test_sql_ddl.rs) (execute_create_node_table, execute_create_rel_table)
- [ ] Write `executor/mod.rs` (QueryExecutor struct, new, registries, execute dispatch)
- [ ] Compile check

## 5. Extract Value-to-JSON from [src/lib.rs](file:///C:/Git/ML-Graph/congraphdb/src/lib.rs)
- [ ] Create `src/serialization.rs` with value_to_json_from_ref
- [ ] Update lib.rs to use serialization module
- [ ] Compile check

## 6. Add CLAUDE.md Files
- [ ] Root `CLAUDE.md`
- [ ] `src/CLAUDE.md`
- [ ] `src/query/CLAUDE.md`
- [ ] `src/query/parser/CLAUDE.md`
- [ ] `src/query/processor/CLAUDE.md`
- [ ] `src/storage/CLAUDE.md`
- [ ] `npm/CLAUDE.md`

## 7. Final Verification
- [ ] `cargo build` — must pass
- [ ] `cargo test` — all tests pass
- [ ] `node test/run-tests.mjs` — all JS tests pass
