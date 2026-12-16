-- Base de la banque de la série Merise, traduite pour MariaDB (AUTO_INCREMENT au lieu d'IDENTITY).

CREATE TABLE branch(
   id_branch INTEGER NOT NULL AUTO_INCREMENT,
   name VARCHAR(50) NOT NULL,
   address VARCHAR(150) NOT NULL,
   PRIMARY KEY(id_branch)
);

CREATE TABLE customer(
   id_customer INTEGER NOT NULL AUTO_INCREMENT,
   lastname VARCHAR(50) NOT NULL,
   firstname VARCHAR(50) NOT NULL,
   email VARCHAR(100) NOT NULL UNIQUE,
   password VARCHAR(255) NOT NULL,
   branch_id INTEGER NOT NULL,
   sponsor_id INTEGER,
   PRIMARY KEY(id_customer),
   FOREIGN KEY(branch_id) REFERENCES branch(id_branch),
   FOREIGN KEY(sponsor_id) REFERENCES customer(id_customer)
);

CREATE TABLE account(
   id_account INTEGER NOT NULL AUTO_INCREMENT,
   number CHAR(11) NOT NULL UNIQUE,
   balance NUMERIC(12,2) NOT NULL,
   opening_date DATE NOT NULL,
   PRIMARY KEY(id_account)
);

CREATE TABLE current_account(
   id_account INTEGER,
   overdraft_limit NUMERIC(12,2),
   PRIMARY KEY(id_account),
   FOREIGN KEY(id_account) REFERENCES account(id_account)
);

CREATE TABLE savings_account(
   id_account INTEGER,
   interest_rate NUMERIC(5,2) NOT NULL,
   PRIMARY KEY(id_account),
   FOREIGN KEY(id_account) REFERENCES account(id_account)
);

CREATE TABLE customer_holds_account(
   customer_id INTEGER,
   account_id INTEGER,
   PRIMARY KEY(customer_id, account_id),
   FOREIGN KEY(customer_id) REFERENCES customer(id_customer),
   FOREIGN KEY(account_id) REFERENCES account(id_account)
);
