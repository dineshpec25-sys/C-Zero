// C-Zero Custom Client-Side C Interpreter & Linter
// This executes standard C statements, simulates stack/heap memory, 
// pointer dereferencing, arrays, structs, malloc/free, printf/scanf, and prints diagnostics.

class CInterpreter {
  constructor() {
    this.reset();
  }

  reset() {
    this.memory = {}; // Address -> { type, value, name, ref }
    this.variables = {}; // Name -> Address
    this.structs = {}; // Name -> { fields: { fieldName: value } }
    this.structTypes = {}; // StructTypeName -> [ {type, name} ]
    this.heapAllocations = {}; // Address -> { size, freed: false, name }
    this.stdout = [];
    this.warnings = [];
    this.errors = [];
    this.nextStackAddress = 0x7ffd0000;
    this.nextHeapAddress = 0x55550000;
    this.scanfInputs = [];
    this.scanfPointer = 0;
  }

  logStdout(msg) {
    this.stdout.push(msg);
  }

  logWarning(msg) {
    this.warnings.push(msg);
  }

  logError(msg) {
    this.errors.push(msg);
  }

  // Pre-process code to clean comments and structure
  preprocess(code) {
    // Remove multi-line comments
    let cleanCode = code.replace(/\/\*[\s\S]*?\*\//g, "");
    // Remove single-line comments
    cleanCode = cleanCode.replace(/\/\/.*$/gm, "");
    
    // Extract includes and main function body
    const lines = cleanCode.split("\n").map(l => l.trim()).filter(l => l.length > 0);
    const bodyLines = [];
    let insideMain = false;
    let braceCount = 0;

    for (let line of lines) {
      if (line.includes("int main")) {
        insideMain = true;
        if (line.includes("{")) braceCount++;
        continue;
      }
      if (insideMain) {
        if (line.includes("{")) braceCount++;
        if (line.includes("}")) {
          braceCount--;
          if (braceCount === 0) {
            insideMain = false;
            break;
          }
        }
        
        // Handle code statements inside main (split multiple statements on same line)
        if (line !== "{" && line !== "}") {
          // If statement contains block wrappers like for/while, handle carefully
          if (line.startsWith("for") || line.startsWith("while") || line.startsWith("if") || line.startsWith("switch")) {
            bodyLines.push(line);
          } else {
            // Split by semicolon except inside parenthesis/quotes
            const statements = this.splitStatements(line);
            bodyLines.push(...statements);
          }
        }
      } else {
        // Parse struct definitions outside main
        if (line.startsWith("struct") && line.endsWith("{") || line.startsWith("typedef struct")) {
          // Simplistic struct declaration parser
          // We handle inline definitions in preprocess
        }
      }
    }
    return bodyLines;
  }

  splitStatements(line) {
    const statements = [];
    let current = "";
    let inQuote = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"' && line[i-1] !== '\\') {
        inQuote = !inQuote;
      }
      if (char === ';' && !inQuote) {
        if (current.trim().length > 0) {
          statements.push(current.trim() + ";");
        }
        current = "";
      } else {
        current += char;
      }
    }
    if (current.trim().length > 0) {
      statements.push(current.trim());
    }
    return statements;
  }

  // Set inputs for scanf
  setScanfInputs(inputsString) {
    if (!inputsString) return;
    this.scanfInputs = inputsString.split(/[\s,]+/).map(x => x.trim()).filter(x => x.length > 0);
    this.scanfPointer = 0;
  }

  // Parse struct types declared in code
  parseStructTypes(code) {
    const structRegex = /struct\s+(\w+)\s*\{([\s\S]*?)\}/g;
    let match;
    while ((match = structRegex.exec(code)) !== null) {
      const structName = match[1];
      const body = match[2];
      const fields = [];
      const fieldLines = body.split(";").map(f => f.trim()).filter(f => f.length > 0);
      for (let fieldLine of fieldLines) {
        const parts = fieldLine.split(/\s+/);
        if (parts.length >= 2) {
          const type = parts[0];
          const name = parts[1];
          fields.push({ type, name });
        }
      }
      this.structTypes[structName] = fields;
    }

    // Typedef struct parsing
    const typedefRegex = /typedef\s+struct\s*\{([\s\S]*?)\}\s*(\w+);/g;
    while ((match = typedefRegex.exec(code)) !== null) {
      const body = match[1];
      const aliasName = match[2];
      const fields = [];
      const fieldLines = body.split(";").map(f => f.trim()).filter(f => f.length > 0);
      for (let fieldLine of fieldLines) {
        const parts = fieldLine.split(/\s+/);
        if (parts.length >= 2) {
          const type = parts[0];
          const name = parts[1];
          fields.push({ type, name });
        }
      }
      this.structTypes[aliasName] = fields;
    }
  }

  // Execute C code
  run(code, scanfInputs = "") {
    this.reset();
    this.setScanfInputs(scanfInputs);
    
    // Find struct declarations first
    this.parseStructTypes(code);

    const statements = this.preprocess(code);
    
    if (statements.length === 0) {
      this.logError("No C main execution block or statements found.");
      return this.getResult();
    }

    // Basic static analysis/warnings before running
    this.lintStaticChecks(code);

    try {
      this.executeBlock(statements);
    } catch (err) {
      this.logError(`Runtime Exception: ${err.message}`);
    }

    // Post-run validation (leaks check)
    this.checkMemoryLeaks();

    return this.getResult();
  }

  lintStaticChecks(code) {
    if (code.includes("scanf") && !code.includes("fgets")) {
      this.logWarning("Industrial Review: Found raw 'scanf' statement. In production code, 'scanf' is dangerous due to buffer overflows. Consider using 'fgets' for string inputs.");
    }
    if (code.includes("strcpy") && !code.includes("strncpy")) {
      this.logWarning("Industrial Review: Found 'strcpy'. This function does not check bounds and is deprecated in high-security environments. Use 'strncpy' instead.");
    }
    if (code.includes("malloc") && !code.includes("free")) {
      this.logWarning("Industrial Review & Linter: 'malloc' is called, but 'free' is missing in the source code. This will cause memory leaks.");
    }
  }

  checkMemoryLeaks() {
    let leakedCount = 0;
    for (let addr in this.heapAllocations) {
      const alloc = this.heapAllocations[addr];
      if (!alloc.freed) {
        leakedCount++;
        this.logWarning(`Memory Leak Alert: Dynamic memory of size ${alloc.size} bytes allocated at address 0x${parseInt(addr).toString(16)} was never freed!`);
      }
    }
    if (leakedCount > 0) {
      this.logError(`Linter Exit Check: Failed memory check due to ${leakedCount} active memory leaks.`);
    }
  }

  executeBlock(statements) {
    let i = 0;
    while (i < statements.length && this.errors.length === 0) {
      let stmt = statements[i].trim();

      // Check semicolons (except for block headers)
      if (!stmt.endsWith(";") && !stmt.startsWith("for") && !stmt.startsWith("while") && !stmt.startsWith("if") && !stmt.startsWith("switch")) {
        this.logError(`Syntax Error: Missing semicolon ';' at the end of statement: "${stmt}"`);
        return;
      }

      // Strip semicolon for expression evaluation
      if (stmt.endsWith(";")) {
        stmt = stmt.slice(0, -1).trim();
      }

      // 1. Handle Flow Control: for loop
      if (stmt.startsWith("for")) {
        i = this.handleForLoop(stmt, statements, i);
      }
      // 2. Handle Flow Control: while loop
      else if (stmt.startsWith("while")) {
        i = this.handleWhileLoop(stmt, statements, i);
      }
      // 3. Handle Control Flow: if
      else if (stmt.startsWith("if")) {
        i = this.handleIfCondition(stmt, statements, i);
      }
      // 4. Handle switch-case statements
      else if (stmt.startsWith("switch")) {
        i = this.handleSwitchCase(stmt, statements, i);
      }
      // 5. Handle return statement
      else if (stmt.startsWith("return")) {
        // Exit block execution
        break;
      }
      // 6. Handle print/printf statements
      else if (stmt.startsWith("printf")) {
        this.handlePrintf(stmt);
        i++;
      }
      // 7. Handle scanf statements
      else if (stmt.startsWith("scanf")) {
        this.handleScanf(stmt);
        i++;
      }
      // 8. Handle Memory release (free)
      else if (stmt.startsWith("free")) {
        this.handleFree(stmt);
        i++;
      }
      // 9. Handle pointer arithmetic or decrement/increment
      else if (stmt.includes("++") || stmt.includes("--")) {
        this.handleIncrementDecrement(stmt);
        i++;
      }
      // 10. Handle variable declaration / assignment
      else {
        this.handleDeclarationOrAssignment(stmt);
        i++;
      }
    }
  }

  // Expression Evaluator
  evaluateExpression(expr) {
    expr = expr.trim();
    if (!expr) return 0;

    // Check if it's a pointer dereference *ptr
    if (expr.startsWith("*") && !expr.includes("+") && !expr.includes("-") && !expr.includes("*") && !expr.includes("/")) {
      const varName = expr.slice(1).trim();
      const addr = this.getVariableAddress(varName);
      const valAddr = this.memory[addr].value;
      if (valAddr === null || valAddr === undefined) {
        throw new Error(`Null pointer dereference of *${varName}`);
      }
      // Check if it's freed heap memory
      this.checkHeapUseAfterFree(valAddr);
      return this.memory[valAddr].value;
    }

    // Check if it's address-of &var
    if (expr.startsWith("&")) {
      const varName = expr.slice(1).trim();
      return this.getVariableAddress(varName);
    }

    // Handle Malloc allocation expression
    if (expr.includes("malloc(")) {
      const sizeMatch = expr.match(/malloc\(([^)]+)\)/);
      if (sizeMatch) {
        const sizeExpr = sizeMatch[1];
        const size = this.evaluateSizeOf(sizeExpr);
        return this.allocateHeap(size);
      }
    }

    // Handle Calloc allocation expression
    if (expr.includes("calloc(")) {
      const sizeMatch = expr.match(/calloc\(([^,]+),([^)]+)\)/);
      if (sizeMatch) {
        const num = this.evaluateExpression(sizeMatch[1]);
        const elemSize = this.evaluateSizeOf(sizeMatch[2]);
        return this.allocateHeap(num * elemSize, true);
      }
    }

    // Array Indexing reading: arr[idx]
    if (expr.includes("[") && expr.endsWith("]")) {
      const match = expr.match(/^(\w+)\[([^\]]+)\]$/);
      if (match) {
        const arrName = match[1];
        const indexExpr = match[2];
        const index = this.evaluateExpression(indexExpr);
        return this.readArrayElement(arrName, index);
      }
    }

    // Struct field reading: structVar.field or structPtr->field
    if (expr.includes(".") || expr.includes("->")) {
      return this.readStructField(expr);
    }

    // Replaces variables in expression with their actual values
    let evalStr = expr;
    // Find variable names (word boundary)
    const varPattern = /\b([a-zA-Z_]\w*)\b/g;
    evalStr = evalStr.replace(varPattern, (match) => {
      // Ignore true/false constants or sizeof calls
      if (match === "sizeof" || match === "NULL") return match;
      if (this.variables[match] !== undefined) {
        const addr = this.variables[match];
        const val = this.memory[addr].value;
        return val === null ? 0 : val;
      }
      return match;
    });

    // Replace NULL
    evalStr = evalStr.replace(/\bNULL\b/g, "0");

    // Replace sizeof expressions
    evalStr = evalStr.replace(/sizeof\s*\(([^)]+)\)/g, (match, p1) => {
      return this.evaluateSizeOf(p1);
    });

    try {
      // Safe client-side math execution for simple arithmetic & comparison
      // eslint-disable-next-line no-eval
      const result = eval(evalStr);
      return typeof result === "boolean" ? (result ? 1 : 0) : result;
    } catch (e) {
      throw new Error(`Failed to evaluate expression: "${expr}"`);
    }
  }

  evaluateSizeOf(typeStr) {
    typeStr = typeStr.trim();
    if (typeStr === "int" || typeStr === "float") return 4;
    if (typeStr === "char") return 1;
    if (typeStr === "double") return 8;
    if (typeStr.endsWith("*")) return 4; // Pointer size is 4 bytes in virtual environment
    if (this.structTypes[typeStr]) {
      // Size of struct is sum of field sizes
      let sum = 0;
      this.structTypes[typeStr].forEach(field => {
        sum += this.evaluateSizeOf(field.type);
      });
      return sum;
    }
    // Default size of custom variable type if matched
    if (this.variables[typeStr] !== undefined) {
      const addr = this.variables[typeStr];
      const type = this.memory[addr].type;
      return this.evaluateSizeOf(type);
    }
    return 4; // Fallback
  }

  getVariableAddress(name) {
    if (this.variables[name] === undefined) {
      throw new Error(`Undeclared identifier variable: "${name}"`);
    }
    return this.variables[name];
  }

  // Write/declare variable
  handleDeclarationOrAssignment(stmt) {
    stmt = stmt.trim();
    // Match type declaration with initialization e.g.: int x = 5
    // Types supported: int, float, double, char, struct T, type*, Point etc
    const declMatch = stmt.match(/^([\w\s\*]+)\s+(\*?\w+)\s*=\s*(.+)$/);
    
    if (declMatch) {
      let type = declMatch[1].trim();
      let name = declMatch[2].trim();
      const valExpr = declMatch[3].trim();

      // Check if pointer type or if asterisk is attached to variable name
      if (name.startsWith("*")) {
        type += "*";
        name = name.slice(1);
      }

      // Handle array declarations like: int arr[4] = {10, 20}
      if (name.includes("[")) {
        this.handleArrayDeclaration(type, name, valExpr);
        return;
      }

      // Evaluate value
      const val = this.evaluateExpression(valExpr);
      this.declareVariable(type, name, val);
      return;
    }

    // Match type declaration without initialization e.g.: int x;
    const emptyDeclMatch = stmt.match(/^([\w\s\*]+)\s+(\*?\w+)$/);
    if (emptyDeclMatch) {
      let type = emptyDeclMatch[1].trim();
      let name = emptyDeclMatch[2].trim();
      if (name.startsWith("*")) {
        type += "*";
        name = name.slice(1);
      }
      if (name.includes("[")) {
        this.handleArrayDeclaration(type, name, null);
        return;
      }
      this.declareVariable(type, name, null); // Local garbage uninitialized values
      return;
    }

    // Match plain assignment to variable: x = 10 or *p = 20
    const assignMatch = stmt.match(/^([^\=]+)\s*=\s*(.+)$/);
    if (assignMatch) {
      const leftExpr = assignMatch[1].trim();
      const rightExpr = assignMatch[2].trim();
      const rightVal = this.evaluateExpression(rightExpr);

      // Dereferenced pointer write *p = 20
      if (leftExpr.startsWith("*")) {
        const varName = leftExpr.slice(1).trim();
        const addr = this.getVariableAddress(varName);
        const targetAddr = this.memory[addr].value;
        if (targetAddr === null || targetAddr === undefined) {
          throw new Error(`Null pointer dereference in writing *${varName}`);
        }
        this.checkHeapUseAfterFree(targetAddr);
        this.memory[targetAddr].value = rightVal;
        return;
      }

      // Array indexing write: arr[i] = 10
      if (leftExpr.includes("[")) {
        const match = leftExpr.match(/^(\w+)\[([^\]]+)\]$/);
        if (match) {
          const arrName = match[1];
          const index = this.evaluateExpression(match[2]);
          this.writeArrayElement(arrName, index, rightVal);
          return;
        }
      }

      // Struct writing: s.id = 5 or p->id = 5
      if (leftExpr.includes(".") || leftExpr.includes("->")) {
        this.writeStructField(leftExpr, rightVal);
        return;
      }

      // Normal variable assignment: x = 5
      const addr = this.getVariableAddress(leftExpr);
      this.memory[addr].value = rightVal;
      return;
    }
  }

  declareVariable(type, name, value) {
    const addr = this.nextStackAddress;
    this.nextStackAddress += this.evaluateSizeOf(type);
    this.variables[name] = addr;
    this.memory[addr] = { type, value, name };
  }

  // Heap Allocation simulation
  allocateHeap(size, zeroInit = false) {
    const addr = this.nextHeapAddress;
    this.nextHeapAddress += size;
    this.heapAllocations[addr] = { size, freed: false };
    
    // Store zero or mock garbage inside allocated bytes
    const wordCount = Math.ceil(size / 4);
    for (let offset = 0; offset < wordCount; offset++) {
      const targetAddr = addr + (offset * 4);
      this.memory[targetAddr] = {
        type: "heap_byte",
        value: zeroInit ? 0 : Math.floor(Math.random() * 100),
        name: `heap_offset_${offset}`
      };
    }
    return addr;
  }

  handleFree(stmt) {
    const match = stmt.match(/free\(([^)]+)\)/);
    if (!match) {
      throw new Error(`Malformed free statement: "${stmt}"`);
    }
    const varName = match[1].trim();
    const addr = this.getVariableAddress(varName);
    const heapAddr = this.memory[addr].value;
    
    if (heapAddr === 0 || heapAddr === null) {
      // Freeing a NULL pointer is a safe no-op in C
      return;
    }

    if (this.heapAllocations[heapAddr] === undefined) {
      this.logError(`Runtime Memory Error: Freeing pointer "${varName}" that points to non-heap stack address 0x${heapAddr.toString(16)}!`);
      return;
    }

    if (this.heapAllocations[heapAddr].freed) {
      this.logError(`Runtime Security Warning: Double Free detected! Pointer "${varName}" pointing to address 0x${heapAddr.toString(16)} has already been freed!`);
      return;
    }

    this.heapAllocations[heapAddr].freed = true;
    this.memory[addr].value = 0; // standard practice: set pointer to NULL
  }

  checkHeapUseAfterFree(heapAddr) {
    // Find closest boundary address matching heap range
    for (let startAddr in this.heapAllocations) {
      const start = parseInt(startAddr);
      const alloc = this.heapAllocations[startAddr];
      if (heapAddr >= start && heapAddr < (start + alloc.size)) {
        if (alloc.freed) {
          throw new Error(`Use-After-Free violation: Attempting to access dynamic memory at address 0x${heapAddr.toString(16)} which has already been freed!`);
        }
      }
    }
  }

  // Handle Array Declarations
  handleArrayDeclaration(type, nameWithBraces, valExpr) {
    const match = nameWithBraces.match(/^(\w+)\[(\d*)\]$/);
    if (!match) {
      throw new Error(`Invalid array declaration: ${nameWithBraces}`);
    }
    const name = match[1];
    let size = match[2] ? parseInt(match[2]) : 0;

    let initVals = [];
    if (valExpr) {
      // parse values list: {10, 20, 30}
      const valsMatch = valExpr.match(/\{([^}]+)\}/);
      if (valsMatch) {
        initVals = valsMatch[1].split(",").map(x => this.evaluateExpression(x));
      }
    }

    if (size === 0) {
      size = initVals.length;
    }
    if (size === 0) {
      throw new Error(`Array "${name}" declared with size 0 or empty values.`);
    }

    // Allocate stack address for the array
    const startAddr = this.nextStackAddress;
    const elementSize = this.evaluateSizeOf(type);
    this.nextStackAddress += (size * elementSize);
    this.variables[name] = startAddr;

    // Store array meta
    this.memory[startAddr] = {
      type: `${type}[]`,
      value: startAddr, // Array evaluates to its memory address
      size: size,
      elementSize: elementSize,
      name: name
    };

    // Store contiguous elements in virtual memory
    for (let i = 0; i < size; i++) {
      const targetAddr = startAddr + (i * elementSize);
      this.memory[targetAddr] = {
        type: type,
        value: i < initVals.length ? initVals[i] : 0, // pad with zeros if list is shorter than array size
        name: `${name}[${i}]`
      };
    }
  }

  readArrayElement(arrName, index) {
    const startAddr = this.getVariableAddress(arrName);
    const meta = this.memory[startAddr];
    if (!meta || !meta.type.includes("[]")) {
      throw new Error(`"${arrName}" is not an array.`);
    }
    if (index < 0 || index >= meta.size) {
      this.logError(`Runtime Out-of-Bounds Check: Index ${index} is outside bounds of array "${arrName}" of size ${meta.size}. This triggers a Buffer Overflow!`);
      return 0;
    }
    const elemAddr = startAddr + (index * meta.elementSize);
    return this.memory[elemAddr].value;
  }

  writeArrayElement(arrName, index, value) {
    const startAddr = this.getVariableAddress(arrName);
    const meta = this.memory[startAddr];
    if (!meta || !meta.type.includes("[]")) {
      throw new Error(`"${arrName}" is not an array.`);
    }
    if (index < 0 || index >= meta.size) {
      this.logError(`Runtime Out-of-Bounds Check: Buffer Overflow prevented! Attempting to write index ${index} into array "${arrName}" of size ${meta.size}.`);
      return;
    }
    const elemAddr = startAddr + (index * meta.elementSize);
    this.memory[elemAddr].value = value;
  }

  // Handle pointer arithmetic, like p++ or p += 1
  handleIncrementDecrement(stmt) {
    const incMatch = stmt.match(/^(\w+)\s*\+\+$/);
    if (incMatch) {
      const varName = incMatch[1];
      const addr = this.getVariableAddress(varName);
      const val = this.memory[addr].value;
      const type = this.memory[addr].type;
      
      if (type.endsWith("*")) {
        // Increment pointer address by size of base type
        const baseType = type.slice(0, -1);
        const shift = this.evaluateSizeOf(baseType);
        this.memory[addr].value = val + shift;
      } else {
        this.memory[addr].value = val + 1;
      }
      return;
    }

    const decMatch = stmt.match(/^(\w+)\s*\-\-$/);
    if (decMatch) {
      const varName = decMatch[1];
      const addr = this.getVariableAddress(varName);
      const val = this.memory[addr].value;
      const type = this.memory[addr].type;

      if (type.endsWith("*")) {
        const baseType = type.slice(0, -1);
        const shift = this.evaluateSizeOf(baseType);
        this.memory[addr].value = val - shift;
      } else {
        this.memory[addr].value = val - 1;
      }
      return;
    }
  }

  // Struct Parsing Helper
  readStructField(expr) {
    const isArrow = expr.includes("->");
    const separator = isArrow ? "->" : ".";
    const parts = expr.split(separator).map(x => x.trim());
    if (parts.length < 2) throw new Error(`Invalid struct access: "${expr}"`);

    const varName = parts[0];
    const fieldName = parts[1];

    if (isArrow) {
      // Pointer dereference
      const ptrAddr = this.getVariableAddress(varName);
      const structAddr = this.memory[ptrAddr].value;
      if (structAddr === null || structAddr === 0) {
        throw new Error(`Null pointer dereference in accessing field "${fieldName}" of pointer "${varName}"`);
      }
      this.checkHeapUseAfterFree(structAddr);
      
      const fieldAddr = structAddr + this.getFieldOffset(ptrAddr, fieldName, true);
      return this.memory[fieldAddr] ? this.memory[fieldAddr].value : 0;
    } else {
      // Local struct access
      const structAddr = this.getVariableAddress(varName);
      const fieldAddr = structAddr + this.getFieldOffset(structAddr, fieldName, false);
      return this.memory[fieldAddr] ? this.memory[fieldAddr].value : 0;
    }
  }

  writeStructField(expr, value) {
    const isArrow = expr.includes("->");
    const separator = isArrow ? "->" : ".";
    const parts = expr.split(separator).map(x => x.trim());
    if (parts.length < 2) throw new Error(`Invalid struct assignment: "${expr}"`);

    const varName = parts[0];
    const fieldName = parts[1];

    if (isArrow) {
      const ptrAddr = this.getVariableAddress(varName);
      const structAddr = this.memory[ptrAddr].value;
      if (structAddr === null || structAddr === 0) {
        throw new Error(`Null pointer dereference in writing field "${fieldName}" of pointer "${varName}"`);
      }
      this.checkHeapUseAfterFree(structAddr);
      const fieldAddr = structAddr + this.getFieldOffset(ptrAddr, fieldName, true);
      if (this.memory[fieldAddr]) {
        this.memory[fieldAddr].value = value;
      }
    } else {
      const structAddr = this.getVariableAddress(varName);
      const fieldAddr = structAddr + this.getFieldOffset(structAddr, fieldName, false);
      if (this.memory[fieldAddr]) {
        this.memory[fieldAddr].value = value;
      }
    }
  }

  getFieldOffset(baseAddr, fieldName, isPointerType) {
    // Determine the struct type name
    let typeName = this.memory[baseAddr].type;
    if (isPointerType) {
      if (typeName.endsWith("*")) typeName = typeName.slice(0, -1).trim();
    }
    
    // Strip keyword "struct " if it exists
    if (typeName.startsWith("struct ")) {
      typeName = typeName.replace("struct ", "").trim();
    }

    const fields = this.structTypes[typeName];
    if (!fields) {
      throw new Error(`Unknown structure type: "${typeName}"`);
    }

    let offset = 0;
    for (let field of fields) {
      if (field.name === fieldName) {
        return offset;
      }
      offset += this.evaluateSizeOf(field.type);
    }
    throw new Error(`Structure "${typeName}" does not contain field "${fieldName}"`);
  }

  // Handle loops (Basic mock simulator execution by evaluating loops)
  handleForLoop(stmt, statements, currentIndex) {
    const match = stmt.match(/for\s*\(([^;]*);([^;]*);([^)]*)\)/);
    if (!match) {
      throw new Error(`Malformed for loop signature: "${stmt}"`);
    }

    const initPart = match[1].trim();
    const condPart = match[2].trim();
    const incPart = match[3].trim();

    // Run loop initialization
    if (initPart) this.handleDeclarationOrAssignment(initPart);

    // Find block lines matching the for loop body
    const bodyLines = this.extractBlockLines(statements, currentIndex + 1);
    
    let iterations = 0;
    while (this.evaluateExpression(condPart) && this.errors.length === 0) {
      iterations++;
      if (iterations > 1000) {
        this.logError("Linter Stop Hook: Infinite Loop detected. Execution stopped after 1000 iterations.");
        break;
      }
      this.executeBlock(bodyLines);
      if (incPart) this.handleDeclarationOrAssignment(incPart);
    }

    return currentIndex + 1 + bodyLines.length; // skip body in outer block runner
  }

  handleWhileLoop(stmt, statements, currentIndex) {
    const match = stmt.match(/while\s*\((.+)\)/);
    if (!match) throw new Error(`Malformed while loop: "${stmt}"`);
    const cond = match[1].trim();

    const bodyLines = this.extractBlockLines(statements, currentIndex + 1);

    let iterations = 0;
    while (this.evaluateExpression(cond) && this.errors.length === 0) {
      iterations++;
      if (iterations > 1000) {
        this.logError("Linter Stop Hook: Infinite Loop detected. Execution stopped after 1000 iterations.");
        break;
      }
      this.executeBlock(bodyLines);
    }

    return currentIndex + 1 + bodyLines.length;
  }

  handleIfCondition(stmt, statements, currentIndex) {
    const match = stmt.match(/if\s*\((.+)\)/);
    if (!match) throw new Error(`Malformed if condition: "${stmt}"`);
    const cond = match[1].trim();

    const ifLines = this.extractBlockLines(statements, currentIndex + 1);
    let nextIndex = currentIndex + 1 + ifLines.length;
    
    // Check if there is an else block
    let elseLines = [];
    if (nextIndex < statements.length && statements[nextIndex].trim().startsWith("else")) {
      elseLines = this.extractBlockLines(statements, nextIndex + 1);
      nextIndex = nextIndex + 1 + elseLines.length;
    }

    const test = this.evaluateExpression(cond);
    if (test) {
      this.executeBlock(ifLines);
    } else if (elseLines.length > 0) {
      this.executeBlock(elseLines);
    }

    return nextIndex;
  }

  handleSwitchCase(stmt, statements, currentIndex) {
    const match = stmt.match(/switch\s*\((.+)\)/);
    if (!match) throw new Error(`Malformed switch statement: "${stmt}"`);
    const condVal = this.evaluateExpression(match[1]);

    const switchLines = this.extractBlockLines(statements, currentIndex + 1);
    
    // Execute matching case
    let executeThisCase = false;
    let foundMatch = false;

    for (let caseLine of switchLines) {
      const c = caseLine.trim();
      if (c.startsWith("case")) {
        const cValExpr = c.match(/case\s+([^:]+):/);
        if (cValExpr) {
          const caseVal = this.evaluateExpression(cValExpr[1]);
          if (caseVal === condVal) {
            executeThisCase = true;
            foundMatch = true;
          }
        }
      } else if (c.startsWith("default")) {
        if (!foundMatch) {
          executeThisCase = true;
        }
      } else if (c.startsWith("break")) {
        executeThisCase = false;
      } else if (executeThisCase) {
        // Strip semicolon and execute
        const cleanStmt = c.endsWith(";") ? c.slice(0, -1) : c;
        this.executeBlock([cleanStmt]);
      }
    }

    return currentIndex + 1 + switchLines.length;
  }

  extractBlockLines(statements, startIndex) {
    // Since statements preprocessor cleans empty braces, we look for matching block lines.
    // If the statements list represents individual lines, we check brackets count:
    let braceCount = 0;
    const blockLines = [];
    let started = false;

    for (let i = startIndex; i < statements.length; i++) {
      const s = statements[i].trim();
      if (s === "{" && !started) {
        started = true;
        braceCount++;
        continue;
      }
      if (s === "}") {
        braceCount--;
        if (braceCount <= 0) break;
      }
      if (started) {
        blockLines.push(s);
      } else {
        // Single statement loop (no braces)
        blockLines.push(s);
        break;
      }
    }
    return blockLines;
  }

  // Printf Handler
  handlePrintf(stmt) {
    const match = stmt.match(/printf\s*\(\s*"([^"]*)"\s*(?:,\s*(.+))?\s*\)/);
    if (!match) {
      throw new Error(`Malformed printf statement: "${stmt}"`);
    }

    let formatStr = match[1];
    const argsStr = match[2];
    
    // Replace escape characters
    formatStr = formatStr.replace(/\\n/g, "\n").replace(/\\t/g, "\t");

    if (!argsStr) {
      this.logStdout(formatStr);
      return;
    }

    // Split args while avoiding commas in function calls like malloc(2 * sizeof(int))
    const args = this.splitArgs(argsStr).map(a => a.trim());
    let argPointer = 0;

    // Regex to find %d, %f, %c, %s, %p format specifiers
    const specifierPattern = /%[dfcps]/g;
    const finalStr = formatStr.replace(specifierPattern, (specifier) => {
      if (argPointer >= args.length) {
        return specifier; // not enough arguments
      }
      const expr = args[argPointer++];
      const val = this.evaluateExpression(expr);

      if (specifier === "%d") {
        return Math.floor(val);
      } else if (specifier === "%f") {
        return parseFloat(val).toFixed(6);
      } else if (specifier === "%c") {
        return typeof val === "number" ? String.fromCharCode(val) : val;
      } else if (specifier === "%p") {
        return `0x${parseInt(val).toString(16)}`;
      } else if (specifier === "%s") {
        // String printing simulation
        return this.readStringFromMemory(val);
      }
      return val;
    });

    this.logStdout(finalStr);
  }

  splitArgs(argsStr) {
    const args = [];
    let current = "";
    let parenCount = 0;
    for (let i = 0; i < argsStr.length; i++) {
      const char = argsStr[i];
      if (char === "(") parenCount++;
      if (char === ")") parenCount--;
      if (char === "," && parenCount === 0) {
        args.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    if (current.trim().length > 0) {
      args.push(current.trim());
    }
    return args;
  }

  readStringFromMemory(addr) {
    if (this.memory[addr] === undefined) {
      // Might be a pointer literal or undefined area
      return "(null)";
    }
    // If it's a character array or string literal address
    let valStr = "";
    let idx = 0;
    while (true) {
      const targetAddr = addr + idx;
      const cell = this.memory[targetAddr];
      if (!cell || cell.value === 0 || cell.value === "\0") {
        break;
      }
      valStr += typeof cell.value === "number" ? String.fromCharCode(cell.value) : cell.value;
      idx++;
      if (idx > 100) break; // protection
    }
    return valStr;
  }

  // Scanf Handler
  handleScanf(stmt) {
    const match = stmt.match(/scanf\s*\(\s*"([^"]*)"\s*,\s*&?(\w+)\s*\)/);
    if (!match) {
      throw new Error(`Malformed scanf statement: "${stmt}". Make sure it reads a variable: scanf("%d", &var);`);
    }

    const format = match[1];
    const varName = match[2];
    const addr = this.getVariableAddress(varName);

    if (this.scanfPointer >= this.scanfInputs.length) {
      // out of inputs
      this.logWarning(`Scanf Warning: Prompt requested input, but no inputs were provided in the compiler input buffer. Defaulting to 0.`);
      this.memory[addr].value = 0;
      return;
    }

    const rawInput = this.scanfInputs[this.scanfPointer++];
    let parseVal = 0;
    if (format.includes("%d")) {
      parseVal = parseInt(rawInput) || 0;
    } else if (format.includes("%f")) {
      parseVal = parseFloat(rawInput) || 0.0;
    } else if (format.includes("%c")) {
      parseVal = rawInput.charCodeAt(0) || 0;
    } else if (format.includes("%s")) {
      // String scanf simulation
      this.writeStringToAddress(addr, rawInput);
      return;
    }
    this.memory[addr].value = parseVal;
  }

  writeStringToAddress(addr, str) {
    // Strings in C are null terminated char arrays
    const len = str.length;
    for (let i = 0; i < len; i++) {
      const targetAddr = addr + i;
      this.memory[targetAddr] = {
        type: "char",
        value: str[i],
        name: `${this.memory[addr].name}[${i}]`
      };
    }
    // Null terminate
    this.memory[addr + len] = {
      type: "char",
      value: 0,
      name: `${this.memory[addr].name}[${len}]`
    };
  }

  // Format execution result block
  getResult() {
    return {
      stdout: this.stdout.join(""),
      warnings: this.warnings,
      errors: this.errors,
      memoryLayout: this.getMemoryState()
    };
  }

  getMemoryState() {
    // Format variables list and heap list for dynamic visual displays
    const stack = [];
    const heap = [];
    
    for (let name in this.variables) {
      const addr = this.variables[name];
      const cell = this.memory[addr];
      if (cell) {
        let valStr = cell.value;
        if (cell.type.endsWith("*")) {
          valStr = cell.value === 0 ? "NULL" : `0x${cell.value.toString(16)}`;
        }
        stack.push({
          name: name,
          address: `0x${addr.toString(16)}`,
          type: cell.type,
          value: valStr
        });
      }
    }

    for (let addr in this.heapAllocations) {
      const alloc = this.heapAllocations[addr];
      const numericAddr = parseInt(addr);
      const cell = this.memory[numericAddr];
      
      heap.push({
        address: `0x${numericAddr.toString(16)}`,
        size: alloc.size,
        freed: alloc.freed,
        value: cell ? cell.value : "?"
      });
    }

    return { stack, heap };
  }
}

// Export for browser script imports
window.CInterpreter = CInterpreter;
