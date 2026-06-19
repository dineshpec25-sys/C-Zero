// C Programming Curriculum Database
// Contains 10 modules, each with multiple subtopics containing:
// - title: Human readable name
// - guide: Markdown description/explanation
// - summary: Bullets for quick recap
// - industrialReview: Real-world standards, warnings, and code reviews
// - template: Starter C code for the interactive interpreter

const C_CURRICULUM = {
  intro: {
    title: "1. Introduction to C",
    subtopics: {
      structure: {
        title: "Structure of a C Program",
        guide: `
### The Skeleton of C
Every C program follows a standard structure. Let's examine a minimal C file:

\`\`\`c
#include <stdio.h>

int main() {
    printf("Hello, World!\\n");
    return 0;
}
\`\`\`

1. **Header Inclusion (\`#include <stdio.h>\`)**: Tells the compiler to include the Standard Input/Output library. This library provides functions like \`printf\`.
2. **Main Function (\`int main()\` )**: The entry point of *every* C program. Code execution starts here.
3. **Curly Braces (\`{}\`)**: Enclose the block of code belonging to the main function.
4. **Statements**: Instructions executed sequentially. Each statement in C **must** end with a semicolon (\`;\`).
5. **Return Statement (\`return 0;\`)**: Terminates the \`main\` function and returns a status code to the operating system. Return code \`0\` signifies successful execution.
        `,
        summary: `
* **Header Files**: Use \`#include\` to bring in standard functions (e.g. \`stdio.h\` for console I/O).
* **Main Function**: Execution begins at \`int main()\`.
* **Semicolons**: Mandatory at the end of every statement.
* **Return Code**: returning \`0\` means success; non-zero means an error occurred.
        `,
        industrialReview: `
### Code Review Checklist
* **Return Value**: Always explicitly define \`int main()\` and end with \`return 0;\`. Avoid using \`void main()\` which is obsolete and non-standard.
* **Brace Style**: Choose a consistent brace style (K&R style with opening brace on the same line, or Allman style on a new line). Industry standard checkers (linters) enforce a single style across a codebase.
* **Comments**: Document non-obvious logic using \`//\` (single line) or \`/* */\` (multi-line).
        `,
        template: `#include <stdio.h>

int main() {
    // Write your code below!
    printf("Welcome to C-Zero!\\n");
    return 0;
}
`
      },
      setup: {
        title: "Setting up & Compiling",
        guide: `
### Compiling C Code
C is a compiled language, which means your human-readable code must be translated into machine instructions (binary) by a compiler (like GCC or Clang) before running.

1. **Source Code**: Saved as \`main.c\`.
2. **Compilation**: Running compiler tool:
   \`\`\`bash
   gcc main.c -o myprogram
   \`\`\`
   This builds an executable called \`myprogram.exe\` (on Windows) or \`myprogram\` (on Linux/macOS).
3. **Execution**: Running the binary:
   \`\`\`bash
   ./myprogram
   \`\`\`
        `,
        summary: `
* **Compilation**: Translates source code (.c) into executable binary files.
* **GCC Compiler**: The industry standard open-source C compiler.
* **Flags**: Use compiler flags (like \`-o\` for custom binary name) to control compilation.
        `,
        industrialReview: `
### Professional Best Practices
* **Compiler Warnings**: In production environments, always compile with warnings enabled. Use the \`-Wall\` and \`-Wextra\` flags to let the compiler highlight potential issues.
  \`\`\`bash
  gcc -Wall -Wextra main.c -o main
  \`\`\`
* **Build Systems**: In real industrial projects, you don't compile files individually. Tools like **Make**, **CMake**, or **Meson** are used to coordinate compilation of hundreds of files.
        `,
        template: `#include <stdio.h>

int main() {
    printf("Compiling successfully!\\n");
    return 0;
}
`
      }
    }
  },
  variables: {
    title: "2. Variables & Data Types",
    subtopics: {
      types: {
        title: "Primitive Data Types",
        guide: `
### Storing Data in Memory
Variables are named storage locations in memory. In C, you must declare the **data type** of a variable before using it:

* **\`int\`**: Integer numbers (e.g. \`42\`, \`-15\`). Usually occupies 4 bytes.
* **\`float\`**: Single-precision decimal numbers (e.g. \`3.1415f\`). Occupies 4 bytes.
* **\`char\`**: Single character (e.g. \`'A'\`, \`'9'\`). Occupies 1 byte. Characters are internally stored as integer values (ASCII codes).
* **\`double\`**: Double-precision decimals (e.g. \`2.7182818\`). Occupies 8 bytes.

\`\`\`c
int age = 21;
float temp = 98.6f;
char grade = 'A';
\`\`\`
        `,
        summary: `
* **Static Typing**: Variable types are declared explicitly and cannot change.
* **Format Specifiers**: Use \`printf\` placeholders matched to types (\`%d\` for integer, \`%f\` for float, \`%c\` for character).
* **ASCII Standard**: Characters in C are represented by numeric indices.
        `,
        industrialReview: `
### Industry Rules
* **Uninitialized Variables**: Local variables in C do **not** default to zero. They contain whatever garbage was left in memory, leading to unpredictable bugs! **Always initialize variables when declaring them.**
  \`\`\`c
  int score = 0; // Good
  int points;    // Dangerous (contains random garbage)
  \`\`\`
* **Fixed Width Types**: In industrial code (embedded systems, kernel design), standard \`int\` sizes can vary between hardware architectures. Developers use \`<stdint.h>\` to declare explicit sizes like \`int32_t\` (always 32 bits) or \`uint8_t\` (unsigned 8-bit byte).
        `,
        template: `#include <stdio.h>

int main() {
    int score = 100;
    float precision = 99.87;
    char rank = 'S';

    printf("Score: %d\\n", score);
    printf("Accuracy: %f\\n", precision);
    printf("Rank: %c\\n", rank);

    return 0;
}
`
      },
      format: {
        title: "Format Specifiers (printf/scanf)",
        guide: `
### Console Input and Output
C uses \`printf\` to write to the console and \`scanf\` to read keyboard input.

#### Output formatting
* \`%d\` - Integer
* \`%f\` - Decimal (floating point)
* \`%c\` - Single character
* \`%s\` - Text string
* \`%p\` - Pointer memory address

#### Reading values
We use the address-of operator (\`&\`) in \`scanf\` to tell C where to write the input value:
\`\`\`c
int inputVal;
scanf("%d", &inputVal);
\`\`\`
        `,
        summary: `
* **Format Specifier**: String placeholder starting with \`%\`.
* **\`&\` Operator**: "Address of" operator. Essential for \`scanf\` so it knows where to store data.
* **Newlines**: Use \`\\n\` to start a new line in console output.
        `,
        industrialReview: `
### Safety Alert: Vulnerable inputs!
* **\`scanf\` Security Flaw**: \`scanf\` is notoriously vulnerable to **buffer overflows** when reading strings, because it doesn't limit the number of characters typed by the user. 
* **Industrial Practice**: Never use raw \`scanf("%s", buf)\` in production code. Use \`fgets\` instead, which allows specifying the maximum buffer space size.
* **Return Checking**: Always check the return value of \`scanf\`. It returns the number of successfully read fields. If it returns \`0\`, the input was malformed (e.g. typing "abc" when expecting an integer).
        `,
        template: `#include <stdio.h>

int main() {
    int age = 0;
    printf("Please input your age (type an integer and run):\\n");
    
    // Simulate user input for our interactive interpreter:
    // Try changing the number in scanf
    scanf("%d", &age);
    
    printf("You are %d years old!\\n", age);
    return 0;
}
`
      }
    }
  },
  operators: {
    title: "3. Operators & Expressions",
    subtopics: {
      arithmetic: {
        title: "Arithmetic & Assignment",
        guide: `
### Mathematical Operations in C
C provides rich mathematical operators:
* \`+\` Addition
* \`-\` Subtraction
* \`*\` Multiplication
* \`/\` Division (Be careful: integer division truncates decimal values!)
* \`%\` Modulo (returns the remainder of division, e.g. \`5 % 2 = 1\`)

#### Assignment & Shortcuts
* \`+=\`, \`-=\`, \`*=\`, \`/=\` (e.g. \`x += 5\` is equivalent to \`x = x + 5\`)
* \`++\` and \`--\`: Increment/Decrement by 1.
  * Prefix (\`++x\`): Increments value first, then evaluates expression.
  * Postfix (\`x++\`): Evaluates expression first, then increments.
        `,
        summary: `
* **Modulo (\`%\`)**: Works only on integers.
* **Integer Division**: Divides two integers and discards decimals (e.g. \`7 / 2 = 3\`). To get a decimal result, cast at least one operand: \`(float)7 / 2 = 3.5\`.
* **Increment/Decrement**: \`++x\` vs \`x++\`.
        `,
        industrialReview: `
### Code Review Guide
* **Undefined Behavior**: Never mix multiple increments of the same variable in a single statement (e.g. \`y = x++ + ++x;\`). C standards do not define the execution order for this, resulting in different answers on different compilers!
* **Division by Zero**: Dividing by zero crashes your program immediately with a Floating Point Exception. Always validate divisors before performing division:
  \`\`\`c
  if (divisor != 0) {
      result = num / divisor;
  }
  \`\`\`
        `,
        template: `#include <stdio.h>

int main() {
    int a = 17;
    int b = 5;
    
    printf("Sum: %d\\n", a + b);
    printf("Integer Division: %d\\n", a / b);
    printf("Decimal Division: %f\\n", (float)a / b);
    printf("Remainder (Modulo): %d\\n", a % b);
    
    int c = 10;
    printf("Postfix increment c++: %d\\n", c++);
    printf("After increment c: %d\\n", c);
    
    return 0;
}
`
      },
      logical: {
        title: "Relational & Logical",
        guide: `
### Boolean Logic in C
Traditional C does not have a native \`bool\` type (though \`<stdbool.h>\` was added later in C99). Instead:
* \`0\` represents **False**.
* **Any non-zero value** (usually \`1\`) represents **True**.

#### Relational Operators
Evaluate to \`1\` (True) or \`0\` (False):
* \`==\` (equal to), \`!=\` (not equal to)
* \`>\`, \`<\`, \`>=\`, \`<=\`

#### Logical Operators
Combine multiple conditions:
* \`&&\` (AND): True only if both conditions are true.
* \`||\` (OR): True if at least one condition is true.
* \`!\` (NOT): Reverses the boolean value.
        `,
        summary: `
* **Logical And (\`&&\`)**: Evaluates left side first. If false, stops immediately (Short-circuit evaluation).
* **Logical Or (\`||\`)**: Short-circuits if the left side is true.
* **Equality**: Don't confuse \`==\` (comparison) with \`=\` (assignment).
        `,
        industrialReview: `
### Safety Alert: Assignment Bug
* **Equality vs Assignment**: A classic C bug is typing \`if (x = 5)\` instead of \`if (x == 5)\`. The former assigns \`5\` to \`x\`, evaluates to \`5\` (which is non-zero/True), and executes the block, overriding the variable!
* **Yoda Conditions**: Some coding styles recommend reversing comparisons to catch this error: \`if (5 == x)\`. If you miswrite it as \`if (5 = x)\`, the compiler will report an error because you cannot assign to a constant literal.
        `,
        template: `#include <stdio.h>

int main() {
    int age = 18;
    int hasLicense = 1;
    
    // Check eligibility
    if (age >= 18 && hasLicense) {
        printf("Allowed to drive!\\n");
    } else {
        printf("Not allowed to drive.\\n");
    }
    
    // Demonstrate short-circuiting
    int x = 0;
    if (x != 0 && (10 / x > 1)) {
        printf("This won't crash!\\n");
    } else {
        printf("Short-circuiting prevented division by zero.\\n");
    }
    
    return 0;
}
`
      }
    }
  },
  control: {
    title: "4. Control Flow",
    subtopics: {
      conditional: {
        title: "Decision Making (if, switch)",
        guide: `
### Directing Program Flow
Conditional statements choose different code paths based on expression evaluations.

#### If-Else Ladder
\`\`\`c
if (score >= 90) {
    printf("Grade A\\n");
} else if (score >= 80) {
    printf("Grade B\\n");
} else {
    printf("Grade F\\n");
}
\`\`\`

#### Switch-Case
Useful when comparing a single integer or character variable against multiple constants:
\`\`\`c
switch (grade) {
    case 'A':
        printf("Excellent!\\n");
        break; // Crucial to prevent falling through to next cases!
    case 'B':
        printf("Good!\\n");
        break;
    default:
        printf("Invalid grade\\n");
}
\`\`\`
        `,
        summary: `
* **\`if\` / \`else if\` / \`else\`**: Evaluated sequentially from top to bottom.
* **\`switch\`**: Faster matching for exact integer/char constants.
* **\`break\`**: Stops execution inside a case and exits the switch block.
        `,
        industrialReview: `
### Industry Code Reviews
* **Switch Fall-Through**: If you forget \`break;\`, execution will "fall through" and run the next case's statements as well. If fall-through is intentional, always document it with a comment: \`/* Intentional Fall-Through */\` to pass linter validations.
* **Default Case**: Always include a \`default\` block in \`switch\` statements to catch unexpected input values, even if you think you've handled every case.
        `,
        template: `#include <stdio.h>

int main() {
    int errorCode = 404;
    
    switch (errorCode) {
        case 200:
            printf("Success!\\n");
            break;
        case 404:
            printf("Error: File Not Found!\\n");
            break;
        case 500:
            printf("Error: Internal Server Failure!\\n");
            break;
        default:
            printf("Unknown error code!\\n");
    }
    return 0;
}
`
      },
      loops: {
        title: "Loops (for, while, do-while)",
        guide: `
### Repeating Code Blocks
Loops execute statements repeatedly as long as a condition is satisfied.

#### 1. For Loop
Ideal when the number of iterations is known beforehand:
\`\`\`c
for (int i = 0; i < 5; i++) {
    printf("%d ", i); // Outputs: 0 1 2 3 4
}
\`\`\`

#### 2. While Loop
Evaluates the condition *before* entering the loop. Used when number of loops is dynamic:
\`\`\`c
int x = 5;
while (x > 0) {
    printf("%d ", x--);
}
\`\`\`

#### 3. Do-While Loop
Guarantees the loop block runs **at least once** because the condition is evaluated at the end:
\`\`\`c
int y = 0;
do {
    printf("Runs once even though y is 0!\\n");
} while (y > 0);
\`\`\`
        `,
        summary: `
* **Initialization, Condition, Increment**: The three parts of loop control.
* **\`while\` vs \`do-while\`**: Pre-test vs. post-test condition checks.
* **Infinite Loops**: Occur if the loop condition never becomes false (e.g. \`while(1)\`).
        `,
        industrialReview: `
### Industrial Guidelines
* **Bound Checks**: Ensure the loop variables have a safe upper bound. Infinite loops in embedded systems can drain battery, cause hardware overheating, or lock processors.
* **Off-By-One Errors**: Be extremely careful with comparisons (\`<\` vs \`<=\`). A common mistake is looping to \`i <= size\` on an array, causing an index out of bounds error on the final loop.
        `,
        template: `#include <stdio.h>

int main() {
    printf("For Loop:\\n");
    for (int i = 1; i <= 5; i++) {
        printf("Count: %d\\n", i);
    }
    
    printf("\\nWhile Loop:\\n");
    int count = 3;
    while (count > 0) {
        printf("T-Minus: %d\\n", count);
        count--;
    }
    
    return 0;
}
`
      }
    }
  },
  functions: {
    title: "5. Functions",
    subtopics: {
      basics: {
        title: "Declaration & Scope",
        guide: `
### Modular Code Blocks
Functions break complex tasks into manageable components. A function takes inputs (arguments), processes them, and returns an output.

#### Function Structure
\`\`\`c
// Function Prototype (Declaration)
int addNumbers(int a, int b);

int main() {
    int result = addNumbers(5, 10); // Function Call
    printf("Sum: %d", result);
    return 0;
}

// Function Definition
int addNumbers(int a, int b) {
    return a + b;
}
\`\`\`

* **Prototypes**: Inform the compiler about the function's name, return type, and argument signatures before it encounters calls in \`main()\`.
* **Scope**: Variables declared inside a function are local to it. They are allocated on the Stack frame and destroyed when the function exits.
        `,
        summary: `
* **Prototype**: Must be declared above the function usage if the implementation is placed below it.
* **Return Type**: Declare \`void\` if the function does not return any value.
* **Variable Scope**: Local variables do not persist outside their defined code block.
        `,
        industrialReview: `
### Best Practices
* **Function Length**: A good function should do *one* thing well. If a function is longer than 50-80 lines of code, it is usually a sign that it should be refactored into smaller sub-functions.
* **Prototype Declarations**: In large industrial projects, prototypes are declared in header files (\`.h\`) and implementation is in source files (\`.c\`). This separates interface from implementation.
        `,
        template: `#include <stdio.h>

// Function Declaration
void greetUser(int times);

int main() {
    greetUser(3);
    return 0;
}

// Function Definition
void greetUser(int times) {
    for (int i = 0; i < times; i++) {
        printf("Hello C Programmer!\\n");
    }
}
`
      },
      recursion: {
        title: "Recursion",
        guide: `
### Functions Calling Themselves
Recursion is a programming technique where a function calls itself to solve smaller subproblems of the same problem.

Every recursive function requires:
1. **Base Case**: The stopping condition that stops recursion. Without this, the program runs out of stack memory and crashes.
2. **Recursive Step**: Calling the function itself with modified arguments that move closer to the base case.

#### Example: Factorial
\`\`\`c
int factorial(int n) {
    if (n <= 1) return 1;             // Base Case
    return n * factorial(n - 1);       // Recursive Step
}
\`\`\`
        `,
        summary: `
* **Base Case**: Prevents infinite calls.
* **Stack Memory**: Each recursive call adds a new frame to the call stack.
* **Use Cases**: Useful for trees, binary search, and math calculations (like Fibonacci).
        `,
        industrialReview: `
### High-Risk Alert: Stack Overflow
* **Recursion Stack Overhead**: Every nested recursive call pushes return registers and local variables onto the thread Stack. Deep recursion (e.g. recursion depth of 10,000+) can exhaust stack limits, causing a **Stack Overflow** crash.
* **Production Rule**: In safety-critical industrial applications (like avionics or medical devices governed by MISRA guidelines), recursion is often **forbidden** due to unpredictable runtime stack growth. Developers rewrite algorithms iteratively (using loops) instead.
        `,
        template: `#include <stdio.h>

int sumUpTo(int n) {
    // Base Case
    if (n <= 1) {
        return 1;
    }
    // Recursive Step
    return n + sumUpTo(n - 1);
}

int main() {
    int target = 5;
    int total = sumUpTo(target);
    printf("Sum from 1 to %d is: %d\\n", target, total);
    return 0;
}
`
      }
    }
  },
  arrays_strings: {
    title: "6. Arrays & Strings",
    subtopics: {
      arrays: {
        title: "1D and 2D Arrays",
        guide: `
### Sequential Data Blocks
An array stores multiple items of the same data type in contiguous memory locations.

#### 1D Arrays
\`\`\`c
int grades[5] = {90, 85, 77, 98, 92};
grades[0] = 95; // Modify first element (0-indexed!)
\`\`\`

#### 2D Arrays (Matrices)
\`\`\`c
int matrix[2][3] = {
    {1, 2, 3},
    {4, 5, 6}
};
int val = matrix[1][2]; // Accesses row 1, col 2 (value: 6)
\`\`\`
        `,
        summary: `
* **Contiguous Memory**: Array elements are lined up side-by-side in RAM.
* **Zero-Indexed**: The first element is always at index \`0\`.
* **Static Size**: The size of standard C arrays must be fixed at compile time.
        `,
        industrialReview: `
### Critical Bug Warning: Buffer Overflow
* **Out of Bounds**: C does **not** check if your indices are valid at runtime. Accessing \`grades[10]\` when size is \`5\` triggers undefined behavior. It reads or writes to adjacent memory locations!
* **Security Implications**: Writing out of array bounds is called a **buffer overflow**. Overwriting return addresses in local stacks is the source of many global cyber security exploits! Always validate indices:
  \`\`\`c
  if (idx >= 0 && idx < MAX_SIZE) {
      arr[idx] = val;
  }
  \`\`\`
        `,
        template: `#include <stdio.h>

int main() {
    int numbers[4] = {10, 20, 30, 40};
    
    // Modify element
    numbers[2] = 99;
    
    // Print all
    for (int i = 0; i < 4; i++) {
        printf("Index %d: %d\\n", i, numbers[i]);
    }
    return 0;
}
`
      },
      strings: {
        title: "Strings & String library",
        guide: `
### Characters Arrays & Null Terminators
In C, there is no built-in "String" variable type. Instead, strings are represented as **null-terminated character arrays**.

\`\`\`c
char name[6] = "Hello";
\`\`\`
Under the hood, memory looks like: \`['H', 'e', 'l', 'l', 'o', '\\0']\`.
The Special character \`\\0\` is the **Null Character**. It marks the end of the text. Without it, print functions would print garbage characters continuously until they hit a random zero byte in RAM.

#### Common Functions (\`<string.h>\`)
* \`strlen(str)\`: Returns length of string (excluding \`\\0\`).
* \`strcpy(dest, src)\`: Copies source string into destination.
* \`strcmp(str1, str2)\`: Compares two strings alphabetically. Returns \`0\` if identical.
        `,
        summary: `
* **Null Terminator (\`\\0\`)**: Crucial separator marking the string boundary.
* **Buffer Size**: When declaring arrays for strings, always make room for the extra byte containing the null terminator.
* **String comparisons**: \`str1 == str2\` compares pointer memory addresses, **not** the characters inside. Use \`strcmp\` instead!
        `,
        industrialReview: `
### Safety Alert: Deprecated Functions
* **Unsafe Copying**: Standard \`strcpy\` and \`strcat\` will write characters infinitely without verifying if the target array has enough capacity. This is a common exploit vector.
* **Secure Replacements**: Standard security review requires using bounded functions like \`strncpy\` or compiler specific alternatives:
  \`\`\`c
  // Instead of strcpy(dest, src);
  strncpy(dest, src, sizeof(dest) - 1);
  dest[sizeof(dest) - 1] = '\\0'; // Ensure termination
  \`\`\`
        `,
        template: `#include <stdio.h>
#include <string.h>

int main() {
    char greeting[20] = "Hello";
    char name[10] = "World";
    
    // String length
    printf("Length of name: %d\\n", (int)strlen(name));
    
    // String comparison
    if (strcmp(greeting, "Hello") == 0) {
        printf("Greeting matches!\\n");
    }
    
    return 0;
}
`
      }
    }
  },
  pointers: {
    title: "7. Pointers",
    subtopics: {
      basics: {
        title: "Addresses & Pointer Declarations",
        guide: `
### Reading Memory Directly
A pointer is a variable that stores the **memory address** of another variable. Understanding pointers is essential to master C.

#### Key Operators
1. **Address-of Operator (\`&\`)**: Returns the memory address of a variable.
2. **Dereference Operator (\`*\`)**: Accesses the value stored at the address pointed to by a pointer.

\`\`\`c
int num = 10;
int *ptr = &num; // ptr stores the address of num

printf("Address: %p\\n", ptr); // E.g. 0x7ffd82e34fa4
printf("Value: %d\\n", *ptr);  // Dereference: prints 10

*ptr = 20; // Modifies the value of num through the pointer!
\`\`\`
        `,
        summary: `
* **Pointer Declaration**: Use \`type *name;\` to declare a pointer.
* **\`&\`**: Fetches the numeric index of the RAM cell holding a variable.
* **\`*\`**: Follows the pointer to read/write the variable's value.
        `,
        industrialReview: `
### Safety Alert: Null and Wild Pointers
* **Dangling Pointers**: Declaring \`int *p;\` without initializing leaves it pointing to a random spot in RAM. Attempting to write to it (\`*p = 5;\`) can corrupt other variables, system files, or crash the OS.
* **Null Check**: Always initialize pointers to \`NULL\` if they aren't assigned an address immediately, and check pointers before using them:
  \`\`\`c
  int *ptr = NULL;
  // ... code ...
  if (ptr != NULL) {
      *ptr = 42;
  }
  \`\`\`
        `,
        template: `#include <stdio.h>

int main() {
    int target = 45;
    int* addressHolder = &target;
    
    printf("Target variable value: %d\\n", target);
    printf("Target variable address: %p\\n", addressHolder);
    
    // Modify using pointer dereference
    *addressHolder = 88;
    printf("New target value (modified via pointer): %d\\n", target);
    
    return 0;
}
`
      },
      pointer_arithmetic: {
        title: "Pointer Arithmetic & Arrays",
        guide: `
### Pointers and Array Traversal
Array names behave like constants pointing to the first element of the array. For example, in \`int arr[5]\`, \`arr\` is equivalent to \`&arr[0]\`.

#### Pointer Math
When you increment a pointer (\`ptr++\`), C automatically increases the address by **the size of the data type it points to**.
* If \`ptr\` points to an \`int\` (4 bytes), \`ptr + 1\` shifts the address forward by 4 bytes.
* If \`ptr\` points to a \`char\` (1 byte), \`ptr + 1\` shifts forward by 1 byte.

\`\`\`c
int numbers[3] = {10, 20, 30};
int *p = numbers; // p points to numbers[0]

printf("%d\\n", *p);       // Prints 10
printf("%d\\n", *(p + 1)); // Prints 20 (moves forward 1 int size)
\`\`\`
        `,
        summary: `
* **Array Indexing Syntax**: \`arr[i]\` is compiled as \`*(arr + i)\` internally by C!
* **Type-Aware Math**: Increments automatically match data type size.
        `,
        industrialReview: `
### Code Review Rules
* **Pointer Arithmetic Danger**: Doing pointer arithmetic outside array boundaries is illegal and leads to critical security vulnerabilities. Keep boundaries explicit.
* **Pointer Typing**: Avoid casting pointers unnecessarily. If you must pass a generic address, use a void pointer (\`void *\`), which is C's standard type for generic memory references.
        `,
        template: `#include <stdio.h>

int main() {
    int vals[3] = {5, 15, 25};
    int* p = vals; // points to vals[0]
    
    printf("Value at index 0: %d\\n", *p);
    
    p++; // Increment pointer to point to next element
    printf("Value at index 1: %d\\n", *p);
    
    p++; // Increment to index 2
    printf("Value at index 2: %d\\n", *p);
    
    return 0;
}
`
      }
    }
  },
  structs: {
    title: "8. Structures & Unions",
    subtopics: {
      structures: {
        title: "Declaring & Using Structs",
        guide: `
### Custom Grouped Variables
A structure (\`struct\`) is a user-defined data type that groups related variables of different data types under a single name.

\`\`\`c
struct Student {
    int id;
    char grade;
    float gpa;
}; // Don't forget this semicolon!

struct Student s1 = {101, 'A', 3.85f};
s1.gpa = 3.90f; // Access elements using dot operator (.)
\`\`\`

#### Pointers to Structures
When accessing structure members using a pointer to a struct, use the arrow operator (\`->\`) instead of the dot operator:
\`\`\`c
struct Student *ptr = &s1;
ptr->grade = 'S'; // Equivalent to (*ptr).grade = 'S'
\`\`\`
        `,
        summary: `
* **\`struct\`**: Encompasses multiple member variables of different types.
* **Dot (\`.\`)**: Accesses fields of a local struct instance.
* **Arrow (\`->\`)**: Dereferences and accesses fields of a struct pointer.
        `,
        industrialReview: `
### Industry Code Guidelines
* **Memory Padding**: Structs are not stored back-to-back strictly by size in bytes. Compilers align data on CPU word boundaries, adding invisible padding bytes. Keep this in mind when sending structs over networks or calculating sizes using \`sizeof\`.
* **Passing Structs**: Passing large structs directly to functions copies the entire struct on the stack, which is slow. Instead, **pass a pointer to the structure** and use \`const\` if the function should not modify it:
  \`\`\`c
  void printStudent(const struct Student *s) {
      printf("ID: %d\\n", s->id);
  }
  \`\`\`
        `,
        template: `#include <stdio.h>

struct Item {
    int id;
    int stock;
    float price;
};

int main() {
    struct Item apple = {202, 50, 0.99};
    struct Item* itemPtr = &apple;
    
    // Modify stock through pointer
    itemPtr->stock = 45;
    
    printf("Apple ID: %d\\n", apple.id);
    printf("Remaining Stock: %d\\n", apple.stock);
    printf("Price: $%f\\n", apple.price);
    
    return 0;
}
`
      },
      typedef: {
        title: "typedef Keyword",
        guide: `
### Type Aliasing in C
The \`typedef\` keyword creates a custom nickname (alias) for existing data types. This makes the code shorter and more descriptive.

#### Without \`typedef\`:
\`\`\`c
struct Vehicle { int speed; };
struct Vehicle myCar; // Must prefix with keyword 'struct'
\`\`\`

#### With \`typedef\`:
\`\`\`c
typedef struct {
    int speed;
    float price;
} Vehicle; // Named alias

Vehicle myCar; // cleaner declaration!
\`\`\`
        `,
        summary: `
* **Type Nickname**: Simplifies struct declarations.
* **Alias Name**: Standard convention is capitalizing the type name to differentiate it from local variables.
        `,
        industrialReview: `
### Code Style Guide
* **Readability**: Avoid overusing \`typedef\` for standard pointer types (e.g. \`typedef int* IntPtr;\`). This hides the pointer nature of variables from readers, making memory tracking harder. Use \`typedef\` primarily for custom structs or standard platform-independent integer definitions.
        `,
        template: `#include <stdio.h>

typedef struct {
    int x;
    int y;
} Point;

int main() {
    Point targetPoint = {12, 24};
    printf("Point coordinate: (%d, %d)\\n", targetPoint.x, targetPoint.y);
    return 0;
}
`
      }
    }
  },
  memory: {
    title: "9. Dynamic Memory Allocation",
    subtopics: {
      malloc_calloc: {
        title: "malloc & calloc",
        guide: `
### Dynamic Heap Allocation
Standard variables are managed on the **Stack** and deleted automatically. But what if we need to decide array sizes during program execution?
We request dynamic memory from the **Heap** using standard allocator functions.

#### 1. \`malloc(size_t size)\`
Allocates a block of raw bytes on the heap. Content is uninitialized (contains garbage).
\`\`\`c
int *arr = (int*) malloc(5 * sizeof(int)); // Array of 5 integers
\`\`\`

#### 2. \`calloc(size_t num, size_t size)\`
Allocates memory and clears all bytes to **zero**.
\`\`\`c
int *arr = (int*) calloc(5, sizeof(int)); // Guaranteed filled with zeros
\`\`\`
        `,
        summary: `
* **Heap**: Manual memory store. Persists until freed.
* **\`malloc\`**: Fast, uninitialized memory.
* **\`calloc\`**: Slower, zeroes out memory.
* **\`sizeof\`**: Essential to ensure correct byte allocations across platforms.
        `,
        industrialReview: `
### Safety Rule: Always Null-Check Allocations
* **Out of Memory**: If the system runs out of memory, \`malloc\` and \`calloc\` will return \`NULL\`. Dereferencing a NULL pointer leads to an immediate program crash.
* **Industrial Practice**: Always check the return value of allocation functions before using the memory!
  \`\`\`c
  int *data = malloc(100 * sizeof(int));
  if (data == NULL) {
      // Handle allocation failure
      return -1;
  }
  \`\`\`
        `,
        template: `#include <stdio.h>
#include <stdlib.h>

int main() {
    int size = 3;
    
    // Allocate memory
    int* pHeap = (int*) malloc(size * sizeof(int));
    
    if (pHeap == NULL) {
        printf("Memory allocation failed!\\n");
        return 1;
    }
    
    pHeap[0] = 50;
    pHeap[1] = 60;
    pHeap[2] = 70;
    
    for (int i = 0; i < size; i++) {
        printf("Heap element %d: %d\\n", i, pHeap[i]);
    }
    
    // Free memory
    free(pHeap);
    
    return 0;
}
`
      },
      free: {
        title: "free & Memory Leaks",
        guide: `
### Releasing Allocated Memory
Unlike modern languages (Java, Python, JS) which have automatic Garbage Collectors, C requires **manual memory clean-up**.
Every block of heap memory allocated via \`malloc\` or \`calloc\` must be explicitly released using \`free()\`.

#### Memory Leaks
If you lose references to dynamic memory without freeing it, the memory remains reserved. Over time, memory leaks consume RAM until the program runs out of memory and crashes.

\`\`\`c
void leakFunction() {
    int *temp = malloc(100 * sizeof(int));
    // Forgot to call free(temp)
} // temp pointer variable is destroyed, but the 400 bytes on Heap is leaked forever!
\`\`\`
        `,
        summary: `
* **\`free(ptr)\`**: Releases the memory block back to the OS.
* **Double Free**: Calling \`free()\` twice on the same pointer causes critical memory corruption crashes.
* **After Freeing**: Set pointers to \`NULL\` to prevent accidentally dereferencing them.
        `,
        industrialReview: `
### Code Review: Heap Management
* **Dangling References**: After freeing a pointer, it still points to the same memory cell (which is now invalid). Trying to read/write to it creates a **Use-After-Free** security exploit. 
* **Safe Clean Pattern**: Always nullify pointers right after freeing them:
  \`\`\`c
  free(ptr);
  ptr = NULL; // Safer!
  \`\`\`
* **Static Analysis**: In real-world software, developers use tools like **Valgrind**, **AddressSanitizer**, or static analysis tools (like Coverity) to scan compile outputs for potential memory leaks.
        `,
        template: `#include <stdio.h>
#include <stdlib.h>

int main() {
    int* data = (int*) malloc(10 * sizeof(int));
    
    // Simulate check
    if (data != NULL) {
        data[0] = 999;
        printf("Assigned value: %d\\n", data[0]);
        
        // Properly free memory
        free(data);
        data = NULL; // Prevent use-after-free
    }
    
    printf("Memory freed successfully!\\n");
    return 0;
}
`
      }
    }
  },
  files: {
    title: "10. File Input/Output",
    subtopics: {
      text: {
        title: "Reading & Writing Text Files",
        guide: `
### Persistent Data Storage
Files let us save program state permanently. In C, we handle files using the \`FILE\` structure pointer.

#### Key Functions
* **\`fopen(filename, mode)\`**: Opens a file stream. Modes: \`"r"\` (read), \`"w"\` (write, overwrites existing file), \`"a"\` (append).
* **\`fclose(file_pointer)\`**: Closes the file stream. Always close files to prevent file locking and data corruption.
* **\`fprintf(file_pointer, format, ...)\`**: Writes structured text output to a file.
* **\`fscanf(file_pointer, format, ...)\`**: Reads text from a file.

\`\`\`c
FILE *fp = fopen("output.txt", "w");
if (fp != NULL) {
    fprintf(fp, "Score: %d\\n", 100);
    fclose(fp);
}
\`\`\`
        `,
        summary: `
* **File Stream**: C manages files as byte streams.
* **Modes**: \`"r"\` (read-only), \`"w"\` (write-only), \`"a"\` (append-only).
* **File Closure**: Necessary to write buffer writes to the disk.
        `,
        industrialReview: `
### Industry Rules
* **Resource Leakage**: Open files are represented in operating systems as file descriptors. The OS sets strict limits on how many files a single process can open simultaneously. Forgetting to call \`fclose()\` leads to resource leaks, which can eventually cause subsequent file operations to fail!
* **Robust File Validation**: Always check if \`fopen\` returned \`NULL\` before performing operations:
  \`\`\`c
  FILE *fp = fopen("data.txt", "r");
  if (fp == NULL) {
      perror("Error opening file"); // Prints system error message
      return -1;
  }
  \`\`\`
        `,
        template: `#include <stdio.h>

int main() {
    // Simulator mock file stream:
    // In our interpreter, we simulate writing and reading to a mock file buffer!
    FILE *fp = fopen("student_log.txt", "w");
    
    if (fp == NULL) {
        printf("Failed to open file!\\n");
        return 1;
    }
    
    fprintf(fp, "Name: Dinesh\\nGrade: A+\\n");
    fclose(fp);
    
    printf("Data written to student_log.txt successfully!\\n");
    return 0;
}
`
      }
    }
  }
};
