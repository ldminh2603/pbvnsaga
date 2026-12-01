declare
procedure pr_saga_proc
    (
    p_stmt              in varchar2,
    p_payload           in varchar2,
    p_headers           in varchar2,
    p_output            out varchar2,
    p_output_headers    out varchar2,
    p_output_cursor     out sys_refcursor
    )
is
    c_input        varchar2(200) := ':input';
    c_output       varchar2(200) := ':output';
    c_headers      varchar2(200) := ':headers';
    c_outputcursor varchar2(200) := ':outputcursor';
    c_outputheaders varchar2(200) := ':outputheaders';
    l_stmt       varchar2(32000);
    function qt(p_txt in varchar2) return varchar2
    is
        q varchar2(1) := chr(39);
    begin
        return q|| replace(p_txt,q,q||q) ||q;
    end;
    procedure replace_binds(p_vals in varchar2)
    is
        o     json_object_t := new json_object_t;
        k   json_key_list;
    begin
        if p_vals is not null and trim(p_vals) like '{%}'
        then
            o := json_object_t.parse (p_vals);
            if o is not null
            then
                k := o.get_keys;
                if k is not null
                then
                    for i in k.first .. k.last
                    loop
                        l_stmt := replace(l_stmt,':'||k (i), qt(o.get_string (k(i))));
                    end loop;
                end if;
            end if;
        end if;
    end;
begin
    l_stmt := p_stmt;
    if nvl(instr(replace(replace(replace(p_stmt,c_input),c_output),c_headers),':'),0) > 0
    then
        replace_binds(p_payload);
        replace_binds(p_headers);
    end if;
    if ltrim(lower(l_stmt)) like 'select%'
    or ltrim(lower(l_stmt)) like 'with%'
    then
        l_stmt := replace(l_stmt,c_input, qt(p_payload) );
        l_stmt := replace(l_stmt,c_headers,qt(p_headers));
        open p_output_cursor for l_stmt;
    else
        l_stmt := replace(l_stmt,c_input,           'p__saga__input');
        l_stmt := replace(l_stmt,c_headers,         'p__saga__headers');
        l_stmt := replace(l_stmt,c_outputcursor,    'p__saga__cur_output');
        l_stmt := replace(l_stmt,c_outputheaders,   'p__saga__output_headers');
        l_stmt := replace(l_stmt,c_output,          'p__saga__output');
        l_stmt :=
        'declare procedure pr_sagaExec (
                p__saga__input in varchar2,
                p__saga__headers in varchar2,
                p__saga__output out varchar2,
                p__saga__output_headers out varchar2,
                p__saga__cur_output out SYS_REFCURSOR)
        is begin '|| l_stmt || ' end;
        begin
            pr_sagaExec(:1,:2,:3,:4,:5);
        end;';
        execute immediate l_stmt using in p_payload, in p_headers, out p_output, out p_output_headers, out p_output_cursor;
    end if;
end;
begin
    pr_saga_proc(?,?,?,?,?,?);
end