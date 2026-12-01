begin
    dbms_session.reset_package();
    dbms_application_info.set_module(module_name => ?, action_name => ?);
    execute immediate 'alter session set cursor_sharing=force';
end