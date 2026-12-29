import test from "node:test";
import assert from "node:assert/strict";
import {validate} from "./src/logic.js";
const check=(op,pw,confirm=pw,note="draft")=>validate(op,"test@example.org",pw,confirm,note);
test("short legacy passwords can still open and edit",()=>{
 for(const op of ["open","save"]) assert.equal(check(op,"a"),undefined);
});
test("new passwords and confirmation",()=>{
 assert.ok(check("create","123456789"));
 assert.ok(check("create","1234567890","123"));
 assert.equal(check("create","1234567890"),undefined);
});
test("reject bcrypt truncation and blank edits",()=>{
 assert.ok(check("create","😀".repeat(19)));
 assert.ok(check("save","pw","", "  "));
});
